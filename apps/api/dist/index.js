import { loadEnvironmentConfig } from '@dex-ai/config';
import { buildApiServer, loadDotEnvIfPresent } from './server.js';
async function main() {
    loadDotEnvIfPresent();
    const config = loadEnvironmentConfig();
    const server = await buildApiServer(config);
    await server.listen({ port: config.apiPort, host: config.apiHost });
    console.log(`Dex.ai API listening on http://${config.apiHost}:${config.apiPort}`);
}
main().catch((err) => {
    console.error('Fatal error starting Dex.ai API:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map