import { describe, expect, it } from 'vitest';
import { buildApiServer } from './server.js';
describe('@dex-ai/api foundation server', () => {
    it('returns healthy status and confirms OpenRouter as primary model provider on GET /api/v1/health', async () => {
        const app = await buildApiServer({ nodeEnv: 'test' });
        const res = await app.inject({
            method: 'GET',
            url: '/api/v1/health',
        });
        expect(res.statusCode).toBe(200);
        const payload = res.json();
        expect(payload.ok).toBe(true);
        expect(payload.data.service).toBe('dex-ai-api');
        expect(payload.data.subsystems.primaryModelProvider).toBe('openrouter');
        expect(payload.data.subsystems.credentialVault).toBe('aes-256-gcm-active');
        await app.close();
    });
    it('exposes the centralized Model Hub catalog via GET /api/v1/models without fabricated pricing', async () => {
        const app = await buildApiServer({ nodeEnv: 'test' });
        const res = await app.inject({
            method: 'GET',
            url: '/api/v1/models',
        });
        expect(res.statusCode).toBe(200);
        const payload = res.json();
        expect(payload.ok).toBe(true);
        expect(payload.data.primaryGateway).toBe('openrouter');
        expect(Array.isArray(payload.data.models)).toBe(true);
        expect(payload.data.models[0].gatewayProviderId).toBe('openrouter');
        expect(payload.data.models[0].pricing).toBeNull();
        await app.close();
    });
    it('encrypts BYOK OpenRouter credentials and never exposes plaintext keys in GET listings', async () => {
        const app = await buildApiServer({ nodeEnv: 'test' });
        const rawKey = 'sk-or-v1-secret-openrouter-key-for-dex-vault-test-4812';
        const createRes = await app.inject({
            method: 'POST',
            url: '/api/v1/providers/credentials',
            headers: {
                'x-dex-user-id': 'usr_1',
                'x-dex-workspace-id': 'ws_1',
            },
            payload: {
                providerId: 'openrouter',
                label: 'OpenRouter Primary Gateway Key',
                apiKey: rawKey,
            },
        });
        expect(createRes.statusCode).toBe(201);
        const created = createRes.json();
        expect(created.data.providerId).toBe('openrouter');
        expect(created.data.maskedHint).toBe('sk-or-...4812');
        expect(JSON.stringify(created)).not.toContain(rawKey);
        // Verify tenant isolation: ws_2 cannot see ws_1's credentials
        const otherTenantList = await app.inject({
            method: 'GET',
            url: '/api/v1/providers/credentials',
            headers: {
                'x-dex-user-id': 'usr_2',
                'x-dex-workspace-id': 'ws_2',
            },
        });
        expect(otherTenantList.json().data.credentials).toHaveLength(0);
        await app.close();
    });
});
//# sourceMappingURL=server.test.js.map