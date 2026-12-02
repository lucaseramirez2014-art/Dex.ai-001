import { loadEnvironmentConfig } from '@dex-ai/config';

export interface WorkerQueueDescriptor {
  queueName: 'dex.research.crawl' | 'dex.memory.embed' | 'dex.council.async';
  concurrency: number;
  timeoutMs: number;
}

export const WORKER_QUEUES: readonly WorkerQueueDescriptor[] = [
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
