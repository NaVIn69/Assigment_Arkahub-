// src/crypto.js
import crypto from 'crypto';

/**
 * Generates the MD5 signature required for the API headers.
 * Formula: MD5(URL + Token + Timestamp)
 * @param {string} url - The full API URL.
 * @param {string} token - The authentication token.
 * @param {string} timestamp - The timestamp string (milliseconds).
 * @returns {string} The hex-encoded MD5 hash.
 */
export function generateSignature(url, token, timestamp) {
    const data = `${url}${token}${timestamp}`;
    return crypto.createHash('md5').update(data).digest('hex');
}
