import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { z } from 'zod';
import { DEX_PLATFORM_MODULES, loadEnvironmentConfig, } from '@dex-ai/config';
import { ArenaMatchRequestSchema, ChatMessageInputSchema, CouncilSessionRequestSchema, CreateProviderCredentialRequestSchema, DexFeatureContextSchema, } from '@dex-ai/validation';
import { TenantIsolatedStore } from '@dex-ai/database';
import { DexModelGateway, ProviderCredentialVault, } from '@dex-ai/model-gateway';
import { buildCouncilExecutionDAG, createArenaMatchPlan, } from '@dex-ai/orchestrator';
import { DEFAULT_VECTORBROWSE_PLUGINS, parseEcosystemCommand, } from '@dex-ai/vectorbrowse-sdk';
export function loadDotEnvIfPresent() {
    try {
        const candidates = [
            path.resolve(process.cwd(), '.env'),
            path.resolve(process.cwd(), '../../.env'),
        ];
        for (const envPath of candidates) {
            if (fs.existsSync(envPath)) {
                const raw = fs.readFileSync(envPath, 'utf8');
                for (const line of raw.split('\n')) {
                    const trimmed = line.trim();
                    if (!trimmed || trimmed.startsWith('#'))
                        continue;
                    const eqIdx = trimmed.indexOf('=');
                    if (eqIdx <= 0)
                        continue;
                    const key = trimmed.slice(0, eqIdx).trim();
                    const val = trimmed.slice(eqIdx + 1).trim();
                    if (process.env[key] === undefined) {
                        process.env[key] = val;
                    }
                }
                break;
            }
        }
    }
    catch {
        // Ignore .env read errors in sandboxed/test environments
    }
}
const GatewayStreamRequestSchema = z
    .object({
    modelId: z.string().min(1).max(160).optional(),
    featureContext: DexFeatureContextSchema.default('chat'),
    messages: z.array(ChatMessageInputSchema).min(1).max(100),
    temperature: z.number().min(0).max(2).optional(),
    maxTokens: z.number().int().min(1).max(65536).optional(),
    candidateId: z.string().min(1).max(64).default('primary'),
})
    .strict();
const StoredChatMessageSchema = z.object({
    id: z.string().min(1),
    role: z.enum(['system', 'user', 'assistant', 'tool']),
    content: z.string(),
    reasoning: z.string().optional(),
    modelId: z.string().optional(),
    createdAt: z.string(),
    metrics: z
        .object({
        ttftMs: z.number().nullable(),
        totalLatencyMs: z.number(),
        promptTokens: z.number().nullable(),
        completionTokens: z.number().nullable(),
        estimatedCostUsd: z.number().nullable(),
    })
        .nullable()
        .optional(),
});
const UpsertConversationSchema = z.object({
    id: z.string().min(1).max(100),
    title: z.string().min(1).max(200),
    modelId: z.string().min(1).max(160),
    messages: z.array(StoredChatMessageSchema).max(200),
    createdAt: z.string(),
    updatedAt: z.string(),
});
function resolveRequestTenantContext(req) {
    const userIdHeader = req.headers['x-dex-user-id'];
    const workspaceIdHeader = req.headers['x-dex-workspace-id'];
    const userId = typeof userIdHeader === 'string' && userIdHeader.trim()
        ? userIdHeader.trim()
        : 'usr_foundation_owner';
    const workspaceId = typeof workspaceIdHeader === 'string' && workspaceIdHeader.trim()
        ? workspaceIdHeader.trim()
        : 'ws_dex_primary';
    return {
        userId,
        workspaceId,
        role: 'owner',
    };
}
export async function buildApiServer(customConfig) {
    loadDotEnvIfPresent();
    const config = { ...loadEnvironmentConfig(), ...customConfig };
    const vault = new ProviderCredentialVault(config.masterEncryptionKeyHex);
    const store = new TenantIsolatedStore();
    const conversationsMap = new Map();
    const modelGateway = new DexModelGateway({
        primaryProviderId: config.primaryModelProvider,
        openRouterConfig: config.openRouter,
    });
    // Auto-seed the server's OPENROUTER_API_KEY into the AES-256-GCM vault if present
    if (config.openRouter.apiKey) {
        const defaultTenant = {
            userId: 'usr_foundation_owner',
            workspaceId: 'ws_dex_primary',
            role: 'owner',
        };
        const encrypted = vault.encryptApiKey(config.openRouter.apiKey);
        store.saveCredential(defaultTenant, {
            id: 'cred_openrouter_primary',
            providerId: 'openrouter',
            label: 'OpenRouter Primary Gateway Key (Server Env)',
            maskedHint: encrypted.maskedHint,
            ciphertextB64: encrypted.ciphertextB64,
            ivB64: encrypted.ivB64,
            authTagB64: encrypted.authTagB64,
            keyVersion: encrypted.keyVersion,
            isActive: true,
            createdAt: new Date().toISOString(),
        });
    }
    const app = Fastify({
        logger: config.nodeEnv !== 'test',
    });
    await app.register(cors, {
        origin: true, // Allow apps/web and VectorBrowse chrome-extension:// origin
        credentials: true,
    });
    // 1. Health & Subsystem Readiness
    app.get('/api/v1/health', async () => {
        return {
            ok: true,
            data: {
                service: 'dex-ai-api',
                milestone: '001-foundation',
                status: 'healthy',
                subsystems: {
                    modelGateway: 'ready',
                    primaryModelProvider: config.primaryModelProvider,
                    openRouterConfigured: Boolean(config.openRouter.apiKey),
                    credentialVault: 'aes-256-gcm-active',
                    vectorBrowseBridge: 'ready',
                    redisEnabled: config.enableRedis,
                },
            },
            meta: {
                timestamp: new Date().toISOString(),
            },
        };
    });
    // 2. Ecosystem & Architecture Overview
    app.get('/api/v1/system/overview', async (req) => {
        const tenant = resolveRequestTenantContext(req);
        const configuredCredentials = store.listCredentials(tenant);
        const catalog = modelGateway.getCachedCatalog();
        return {
            ok: true,
            data: {
                product: 'Dex.ai',
                siblingProduct: 'VectorBrowse v1.3.0',
                activeMilestone: '001: Foundation',
                primaryModelGateway: config.primaryModelProvider,
                defaultRoleModels: config.defaultModels,
                modules: DEX_PLATFORM_MODULES,
                catalogModelsCount: catalog.length,
                vectorBrowsePluginsCount: DEFAULT_VECTORBROWSE_PLUGINS.length,
                configuredCredentialsCount: configuredCredentials.length,
                recentGatewayTelemetryCount: modelGateway.getRecentTelemetryLogs().length,
            },
            meta: {
                timestamp: new Date().toISOString(),
            },
        };
    });
    // 3. Centralized Model Hub Catalog (Routed via @dex-ai/model-gateway)
    app.get('/api/v1/models', async () => {
        return {
            ok: true,
            data: {
                primaryGateway: config.primaryModelProvider,
                defaultRoleModels: config.defaultModels,
                models: modelGateway.getCachedCatalog(),
            },
            meta: {
                timestamp: new Date().toISOString(),
            },
        };
    });
    // Live Model Hub Catalog Sync from OpenRouter (/api/v1/models)
    app.post('/api/v1/models/sync', async (_req, reply) => {
        try {
            const synced = await modelGateway.refreshModelCatalog();
            return {
                ok: true,
                data: {
                    primaryGateway: config.primaryModelProvider,
                    syncedCount: synced.length,
                    models: synced,
                },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            };
        }
        catch (err) {
            return reply.status(502).send({
                ok: false,
                error: {
                    code: 'UPSTREAM_CATALOG_SYNC_FAILED',
                    message: err instanceof Error ? err.message : 'Failed to sync OpenRouter model catalog',
                },
            });
        }
    });
    // 4. Unified DexModelGateway Streaming Endpoint (SSE) & Non-Streaming Completion Endpoint
    app.post('/api/v1/gateway/stream', async (req, reply) => {
        const parsed = GatewayStreamRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.status(400).send({
                ok: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid gateway inference payload',
                    details: parsed.error.issues,
                },
            });
        }
        const modelId = parsed.data.modelId ?? config.defaultModels.chatModelId;
        const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        reply.raw.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
            'Access-Control-Allow-Origin': req.headers.origin ?? '*',
        });
        const abortController = new AbortController();
        req.raw.on('close', () => abortController.abort());
        for await (const event of modelGateway.stream({
            runId,
            candidateId: parsed.data.candidateId,
            featureContext: parsed.data.featureContext,
            modelId,
            messages: parsed.data.messages,
            temperature: parsed.data.temperature,
            maxTokens: parsed.data.maxTokens,
            signal: abortController.signal,
        })) {
            reply.raw.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
        }
        reply.raw.end();
        return reply;
    });
    app.post('/api/v1/gateway/complete', async (req, reply) => {
        const parsed = GatewayStreamRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.status(400).send({
                ok: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid gateway inference payload',
                    details: parsed.error.issues,
                },
            });
        }
        const modelId = parsed.data.modelId ?? config.defaultModels.chatModelId;
        const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        let content = '';
        let reasoning = '';
        let metrics = null;
        let streamErr = null;
        for await (const event of modelGateway.stream({
            runId,
            candidateId: parsed.data.candidateId,
            featureContext: parsed.data.featureContext,
            modelId,
            messages: parsed.data.messages,
            temperature: parsed.data.temperature,
            maxTokens: parsed.data.maxTokens,
        })) {
            if (event.type === 'candidate.delta') {
                if (event.channel === 'reasoning')
                    reasoning += event.delta;
                else
                    content += event.delta;
            }
            else if (event.type === 'candidate.metrics') {
                metrics = event.metrics;
            }
            else if (event.type === 'stream.error') {
                streamErr = event;
            }
        }
        if (streamErr) {
            return reply.status(502).send({
                ok: false,
                error: {
                    code: streamErr.code,
                    message: streamErr.message,
                    recoverable: streamErr.recoverable,
                },
            });
        }
        return {
            ok: true,
            data: {
                runId,
                modelId,
                gatewayProviderId: config.primaryModelProvider,
                content,
                reasoning: reasoning || null,
                metrics,
            },
        };
    });
    // 5. BYOK Provider Credential Vault (Server-Side AES-256-GCM Encrypted)
    app.get('/api/v1/providers/credentials', async (req) => {
        const tenant = resolveRequestTenantContext(req);
        return {
            ok: true,
            data: {
                credentials: store.listCredentials(tenant),
            },
            meta: {
                timestamp: new Date().toISOString(),
            },
        };
    });
    app.post('/api/v1/providers/credentials', async (req, reply) => {
        const tenant = resolveRequestTenantContext(req);
        const parsed = CreateProviderCredentialRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.status(400).send({
                ok: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid provider credential payload',
                    details: parsed.error.issues,
                },
            });
        }
        const encrypted = vault.encryptApiKey(parsed.data.apiKey);
        const saved = store.saveCredential(tenant, {
            id: `cred_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            providerId: parsed.data.providerId,
            label: parsed.data.label,
            maskedHint: encrypted.maskedHint,
            ciphertextB64: encrypted.ciphertextB64,
            ivB64: encrypted.ivB64,
            authTagB64: encrypted.authTagB64,
            keyVersion: encrypted.keyVersion,
            isActive: true,
            createdAt: new Date().toISOString(),
        });
        return reply.status(201).send({
            ok: true,
            data: {
                id: saved.id,
                providerId: saved.providerId,
                label: saved.label,
                maskedHint: saved.maskedHint,
                isActive: saved.isActive,
                createdAt: saved.createdAt,
            },
        });
    });
    // 6. VectorBrowse Command Parser & Ecosystem Plugin Bridge
    app.get('/api/v1/vectorbrowse/plugins', async () => {
        return {
            ok: true,
            data: {
                plugins: DEFAULT_VECTORBROWSE_PLUGINS,
            },
        };
    });
    app.post('/api/v1/command/parse', async (req, reply) => {
        const body = req.body;
        if (!body || typeof body.input !== 'string') {
            return reply.status(400).send({
                ok: false,
                error: { code: 'VALIDATION_ERROR', message: 'Field "input" must be a string.' },
            });
        }
        const parsedCommand = parseEcosystemCommand(body.input);
        return {
            ok: true,
            data: parsedCommand,
        };
    });
    // 7. Arena Match Planner (Foundation Contract Verification)
    app.post('/api/v1/arena/plan', async (req, reply) => {
        const parsed = ArenaMatchRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.status(400).send({
                ok: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid Arena match request',
                    details: parsed.error.issues,
                },
            });
        }
        const plan = createArenaMatchPlan(`match_${Date.now()}`, parsed.data);
        return {
            ok: true,
            data: plan,
        };
    });
    // 8. Council Deliberation DAG Planner (Foundation Contract Verification)
    app.post('/api/v1/council/plan', async (req, reply) => {
        const parsed = CouncilSessionRequestSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.status(400).send({
                ok: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid Council session request',
                    details: parsed.error.issues,
                },
            });
        }
        const stages = buildCouncilExecutionDAG(parsed.data);
        return {
            ok: true,
            data: {
                objective: parsed.data.objective,
                maxBudgetTokens: parsed.data.maxBudgetTokens,
                stages,
            },
        };
    });
    // 9. Conversations Persistence (Tenant-Scoped Store, Ready for PostgreSQL Repository Swap)
    app.get('/api/v1/conversations', async (req) => {
        const tenant = resolveRequestTenantContext(req);
        const items = Array.from(conversationsMap.values())
            .filter((c) => c.workspaceId === tenant.workspaceId && c.userId === tenant.userId)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return {
            ok: true,
            data: { conversations: items },
        };
    });
    app.post('/api/v1/conversations', async (req, reply) => {
        const tenant = resolveRequestTenantContext(req);
        const parsed = UpsertConversationSchema.safeParse(req.body);
        if (!parsed.success) {
            return reply.status(400).send({
                ok: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid conversation payload',
                    details: parsed.error.issues,
                },
            });
        }
        const record = {
            ...parsed.data,
            workspaceId: tenant.workspaceId,
            userId: tenant.userId,
        };
        conversationsMap.set(`${tenant.workspaceId}:${record.id}`, record);
        return reply.status(200).send({ ok: true, data: record });
    });
    app.delete('/api/v1/conversations/:id', async (req) => {
        const tenant = resolveRequestTenantContext(req);
        const { id } = req.params;
        const deleted = conversationsMap.delete(`${tenant.workspaceId}:${id}`);
        return { ok: true, data: { deleted } };
    });
    return app;
}
//# sourceMappingURL=server.js.map