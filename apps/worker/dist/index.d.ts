export interface WorkerQueueDescriptor {
    queueName: 'dex.research.crawl' | 'dex.memory.embed' | 'dex.council.async';
    concurrency: number;
    timeoutMs: number;
}
export declare const WORKER_QUEUES: readonly WorkerQueueDescriptor[];
export declare function getWorkerRuntimeStatus(): {
    service: string;
    redisEnabled: boolean;
    queues: readonly WorkerQueueDescriptor[];
};
//# sourceMappingURL=index.d.ts.map