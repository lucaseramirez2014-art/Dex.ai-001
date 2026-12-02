import { type FastifyInstance } from 'fastify';
import { type DexEnvironmentConfig } from '@dex-ai/config';
export declare function loadDotEnvIfPresent(): void;
export declare function buildApiServer(customConfig?: Partial<DexEnvironmentConfig>): Promise<FastifyInstance>;
//# sourceMappingURL=server.d.ts.map