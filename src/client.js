// src/client.js
import axios from 'axios';
import { Config } from './config.js';
import { generateSignature } from './crypto.js';
import { RateLimiter } from './rateLimiter.js';

const rateLimiter = new RateLimiter(Config.RATE_LIMIT_MS);

/**
 * Fetches data for a batch of serial numbers.
 * @param {string[]} serialNumbers - Array of SNs (max 10).
 * @returns {Promise<Object>} The API response data.
 */
async function fetchBatch(serialNumbers) {
    const timestamp = Date.now().toString();
    // IMPORTANT: The user's mock server uses `req.originalUrl` for signature validation.
    // req.originalUrl in Express includes the path and query string.
    // We need to match exactly what the server sees. 
    // Config.API_URL is 'http://localhost:3000/device/real/query'.
    // The server likely sees '/device/real/query'.
    // However, usually client-side signing needs to know exactly what string to sign.
    // Based on the user's "Constraints" provided: "MD5( URL + Token + timestamp )"
    // And the mock server code: `url = req.originalUrl; ... update(url + SECRET_TOKEN + timestamp)`
    // `req.originalUrl` on the server will be `/device/real/query`.
    // So we must sign `/device/real/query`.

    const urlPath = new URL(Config.API_URL).pathname;
    const signature = generateSignature(urlPath, Config.AUTH_TOKEN, timestamp);

    const requestConfig = {
        headers: {
            'timestamp': timestamp,
            'signature': signature,
            'Content-Type': 'application/json'
        }
    };

    const payload = { sn_list: serialNumbers };

    // Wrap the axios call in the rate limiter
    return rateLimiter.schedule(async () => {
        try {
            const response = await axios.post(Config.API_URL, payload, requestConfig);
            return response.data;
        } catch (error) {
            throw error;
        }
    });
}

/**
 * Orchestrates the fetching of all devices with retries.
 * @param {string[]} allSerialNumbers 
 * @returns {Promise<Object>} Aggregated results
 */
export async function fetchAllDevices(allSerialNumbers) {
    const results = {};
    const errors = [];

    // Chunk into batches
    const batches = [];
    for (let i = 0; i < allSerialNumbers.length; i += Config.BATCH_SIZE) {
        batches.push(allSerialNumbers.slice(i, i + Config.BATCH_SIZE));
    }

    console.log(`Starting collection for ${allSerialNumbers.length} devices in ${batches.length} batches...`);

    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        let attempts = 0;
        let success = false;

        while (attempts < Config.MAX_RETRIES && !success) {
            try {
                console.log(`Fetching batch ${i + 1}/${batches.length}...`);
                const data = await fetchBatch(batch);

                // The mock server returns { data: [...] } or { sn: {...} } ?
                // User's mock code: `res.json({ data: results });` where results is an array array of objects.
                // Wait, the user's mock code says:
                // const results = sn_list.map(...) -> array
                // res.json({ data: results })
                // So expectations: response.data.data is the array of device objects.

                // Merge into main results
                // Let's store by SN for easier lookup
                if (data.data && Array.isArray(data.data)) {
                    data.data.forEach(item => {
                        results[item.sn] = item;
                    });
                }

                success = true;
            } catch (error) {
                attempts++;
                console.error(`Error batch ${i + 1} (Attempt ${attempts}):`, error.response?.status || error.message);

                if (error.response?.status === 429) {
                    // Backoff logic
                    await new Promise(r => setTimeout(r, Config.RETRY_DELAY_MS * attempts));
                } else {
                    // Non-429 error, maybe wait a bit anyway
                    await new Promise(r => setTimeout(r, 1000));
                }
            }
        }

        if (!success) {
            console.error(`Failed to fetch batch ${i + 1} after ${Config.MAX_RETRIES} attempts.`);
            errors.push(...batch);
        }
    }

    return { results, errors };
}
