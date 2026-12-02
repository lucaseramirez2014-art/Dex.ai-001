import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@dex-ai/config': path.resolve(__dirname, 'packages/config/src/index.ts'),
      '@dex-ai/design-system': path.resolve(__dirname, 'packages/design-system/src/index.ts'),
      '@dex-ai/validation': path.resolve(__dirname, 'packages/validation/src/index.ts'),
      '@dex-ai/database': path.resolve(__dirname, 'packages/database/src/index.ts'),
      '@dex-ai/vectorbrowse-sdk': path.resolve(__dirname, 'packages/vectorbrowse-sdk/src/index.ts'),
      '@dex-ai/model-gateway': path.resolve(__dirname, 'packages/model-gateway/src/index.ts'),
      '@dex-ai/memory': path.resolve(__dirname, 'packages/memory/src/index.ts'),
      '@dex-ai/orchestrator': path.resolve(__dirname, 'packages/orchestrator/src/index.ts'),
      '@dex-ai/ui': path.resolve(__dirname, 'packages/ui/src/index.ts'),
    },
  },
  test: {
    globals: false,
    environment: 'node',
    include: ['packages/**/src/**/*.test.ts', 'apps/**/src/**/*.test.ts'],
  },
});
