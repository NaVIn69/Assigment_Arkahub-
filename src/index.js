// src/index.js
import { fetchAllDevices } from './client.js';
import { Config } from './config.js';
import fs from 'fs/promises';

async function main() {
    console.log('🚀 Starting EnergyGrid Data Aggregator...');

    // 1. Generate 500 Dummy Serial Numbers (SN-000 to SN-499)
    const serialNumbers = Array.from({ length: Config.TOTAL_DEVICES }, (_, i) =>
        `SN-${String(i).padStart(3, '0')}`
    );

    console.log(`Generated ${serialNumbers.length} serial numbers.`);

    const startTime = Date.now();

    // 2. Fetch Data
    const { results, errors } = await fetchAllDevices(serialNumbers);

    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;

    // 3. Report
    console.log('\n--- Final Report ---');
    console.log(`Total Time: ${duration.toFixed(2)}s`);
    console.log(`Successful: ${Object.keys(results).length}/${Config.TOTAL_DEVICES}`);
    console.log(`Failed: ${errors.length}`);

    if (errors.length > 0) {
        console.log('Failed SNs:', errors.join(', '));
    }

    // Save to file
    await fs.writeFile('telemetry_report.json', JSON.stringify(results, null, 2));
    console.log('Results saved to telemetry_report.json');
}

main().catch(err => console.error('Fatal Error:', err));
