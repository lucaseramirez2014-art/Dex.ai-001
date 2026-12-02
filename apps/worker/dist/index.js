import { loadEnvironmentConfig } from '@dex-ai/config';
export const WORKER_QUEUES = [
    {
        queueName: 'dex.research.crawl',
        concurrency: 4,
        timeoutMs: 45_000,
    },
    {
        queueName: 'dex.memory.embed',
        concurrency: 8,
        timeoutMs: 15_000,
    },
    {
        queueName: 'dex.council.async',
        concurrency: 2,
        timeoutMs: 120_000,
    },
];
export function getWorkerRuntimeStatus() {
    const config = loadEnvironmentConfig();
    return {
        service: 'dex-ai-worker',
        redisEnabled: config.enableRedis,
        queues: WORKER_QUEUES,
    };
}
//# sourceMappingURL=index.js.map