// src/rateLimiter.js

export class RateLimiter {
    /**
     * @param {number} intervalMs - Minimum time between executions in milliseconds.
     */
    constructor(intervalMs) {
        this.intervalMs = intervalMs;
        this.queue = [];
        this.processing = false;
        this.lastRunTime = 0;
    }

    /**
     * Schedules a task to be executed respecting the rate limit.
     * @param {Function} task - A function that returns a Promise.
     * @returns {Promise<any>} The result of the task.
     */
    async schedule(task) {
        return new Promise((resolve, reject) => {
            this.queue.push({ task, resolve, reject });
            this.processQueue();
        });
    }

    async processQueue() {
        if (this.processing || this.queue.length === 0) return;

        this.processing = true;

        // Calculate time to wait
        const now = Date.now();
        const timeSinceLastRun = now - this.lastRunTime;
        const waitTime = Math.max(0, this.intervalMs - timeSinceLastRun);

        if (waitTime > 0) {
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }

        if (this.queue.length > 0) {
            const { task, resolve, reject } = this.queue.shift();

            this.lastRunTime = Date.now();

            try {
                const result = await task();
                resolve(result);
            } catch (error) {
                reject(error);
            }
        }

        this.processing = false;

        if (this.queue.length > 0) {
            this.processQueue();
        }
    }
}
