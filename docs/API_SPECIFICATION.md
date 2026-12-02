# DEX.AI | API & STREAMING SPECIFICATION

**Document Status:** Approved Foundation v1.1.0 (OpenRouter Primary Model Gateway Update)  
**Base URL:** `/api/v1`  
**Transport Protocols:** JSON over HTTPS (`application/json`) & Server-Sent Events (`text/event-stream`)  
**Validation Engine:** `@dex-ai/validation` (Zod strict schemas)

---

## 1. API Design Principles

1. **Contract-First Validation:** Every endpoint request and response is backed by a shared Zod schema in `@dex-ai/validation`, providing compile-time TypeScript safety in `apps/web` and runtime validation in `apps/api`.
2. **Gateway-Mediated AI Operations:** Every AI endpoint (**Chat**, **Arena**, **Council**, **Judge AI**, **Research synthesis**, **Studio transformations**, and **Model Hub catalog sync**) routes exclusively through `@dex-ai/model-gateway` (`DexModelGateway`), which uses **OpenRouter** as the primary default provider infrastructure for v0.1.0.
3. **Zero Fabricated Model Metadata:** Model Hub endpoints return only verified upstream capabilities, context windows, modalities, tool-calling flags, and pricing metadata synced from OpenRouter (`GET /api/v1/models`) or registered direct adapters. Unknown fields are explicitly returned as `null`.
4. **Multiplexed Server-Sent Events (SSE) for Streaming:** All streaming endpoints emit normalized `DexStreamEvent` frames over `text/event-stream`.

---

## 2. Standard Envelopes & Headers

### 2.1 Request Headers
- `Authorization: Bearer <token>` (or `HttpOnly` session cookie `dex_session`)
- `X-Dex-Workspace-Id: <uuid>` (active workspace scope)
- `X-Request-Id: <uuid>` (optional client-generated correlation ID)
- `Content-Type: application/json`

### 2.2 Standard Success Envelope (Non-Streaming)
```json
{
  "ok": true,
  "data": { ... },
  "meta": {
    "requestId": "req_01JDP8...",
    "timestamp": "2026-11-29T21:00:00.000Z"
  }
}
```

### 2.3 Standard Error Envelope (Including Normalized Gateway Errors)
```json
{
  "ok": false,
  "error": {
    "code": "RATE_LIMITED",
    "message": "Rate limit reached on upstream model provider.",
    "retryable": true,
    "providerId": "openrouter"
  },
  "meta": {
    "requestId": "req_01JDP8...",
    "timestamp": "2026-11-29T21:00:00.000Z"
  }
}
```

---

## 3. Core Endpoint Catalog

### 3.1 System & Health
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Liveness and subsystem readiness check (API, `DexModelGateway`, primary provider `openrouter`, AES-256-GCM vault, Redis) |
| `GET` | `/api/v1/system/overview` | Workspace telemetry summary (primary gateway, configurable default role models, catalog counts, VectorBrowse sync status) |

### 3.2 Authentication & Workspaces
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate user and issue `HttpOnly` session + CSRF token |
| `POST` | `/api/v1/auth/logout` | Revoke active session and clear cookies |
| `GET` | `/api/v1/auth/me` | Retrieve current authenticated user profile and active workspace permissions |

### 3.3 Centralized Model Hub & Provider Credentials
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/models` | List Model Hub catalog entries (`id`, `gatewayProviderId`, `upstreamProvider`, `displayName`, `contextWindowTokens`, `inputModalities`, `supportsToolCalling`, `availability`, and nullable `pricing`) alongside configurable default role model IDs |
| `POST` | `/api/v1/models/sync` | Trigger a live server-side catalog refresh from OpenRouter (`GET https://openrouter.ai/api/v1/models`) and registered adapters |
| `GET` | `/api/v1/providers/credentials` | List configured BYOK provider credentials (returns masked hints like `sk-or-...4812`, never plaintext keys) |
| `POST` | `/api/v1/providers/credentials` | Encrypt (AES-256-GCM) and store a new provider API key (`openrouter`, `openai`, `anthropic`, `google`, `xai`, `local`, `dex_hosted`) |
| `DELETE` | `/api/v1/providers/credentials/:id` | Permanently delete a stored provider credential and write an audit log entry |

#### Example `GET /api/v1/models` Response
```json
{
  "ok": true,
  "data": {
    "primaryGateway": "openrouter",
    "defaultRoleModels": {
      "chatModelId": "anthropic/claude-3.7-sonnet",
      "judgeModelId": "openai/o3-mini",
      "synthesisModelId": "google/gemini-2.5-pro"
    },
    "models": [
      {
        "id": "anthropic/claude-3.7-sonnet",
        "gatewayProviderId": "openrouter",
        "upstreamProvider": "anthropic",
        "displayName": "Anthropic: Claude 3.7 Sonnet",
        "description": "Hybrid reasoning model",
        "contextWindowTokens": 200000,
        "maxOutputTokens": 16384,
        "inputModalities": ["text", "image"],
        "outputModalities": ["text"],
        "supportsToolCalling": true,
        "supportsStreaming": true,
        "availability": "available",
        "pricing": {
          "promptUsdPerToken": 0.000003,
          "completionUsdPerToken": 0.000015,
          "promptUsdPerMillion": 3.0,
          "completionUsdPerMillion": 15.0,
          "requestUsdFixed": null,
          "currency": "USD"
        },
        "capabilities": ["streaming", "vision", "tool_use", "reasoning", "long_context"],
        "defaultTemperature": 0.7
      }
    ]
  }
}
```

### 3.4 AI Chat & Conversations (Powered by `DexModelGateway`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/conversations` | List user conversations filtered by project, pinned status, or search query |
| `POST` | `/api/v1/conversations` | Create a new conversation thread (defaults to `DEX_DEFAULT_CHAT_MODEL_ID` if no `modelId` is specified) |
| `GET` | `/api/v1/conversations/:id` | Retrieve conversation metadata and ordered message history |
| `POST` | `/api/v1/conversations/:id/messages/stream` | **(SSE)** Append user message, inject scoped Memory context, and stream response via `DexModelGateway` (`featureContext: 'chat'`) |
| `POST` | `/api/v1/conversations/:id/fork` | Fork a conversation at a specific `messageId` to test an alternative model branch |

### 3.5 Arena & Judge AI (Powered by `DexModelGateway`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/arena/plan` | Validate and construct a blind or non-blind Arena match plan across 2 to 4 models |
| `POST` | `/api/v1/arena/matches/stream` | **(SSE)** Launch a concurrent 2-to-4 model comparison match via `DexModelGateway` (`featureContext: 'arena'`) with optional automated Judge AI evaluation (`featureContext: 'judge_ai'`) |
| `POST` | `/api/v1/arena/matches/:matchId/vote` | Submit a judgment vote (`candidate_a`, `candidate_b`, `tie`, `both_bad`) and reveal masked model identities |
| `GET` | `/api/v1/arena/leaderboard` | Retrieve empirical win rates, ELO ratings, and average TTFT/latency across models for the workspace |

### 3.6 Council (Powered by `DexModelGateway`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/council/plan` | Validate and construct a multi-stage Council execution DAG with bounded token allocations |
| `POST` | `/api/v1/council/sessions/stream` | **(SSE)** Execute a multi-agent deliberation DAG (Proposals -> Critiques -> Chairman Synthesis) via `DexModelGateway` (`featureContext: 'council'`) |
| `GET` | `/api/v1/council/sessions/:id` | Inspect full stage-by-stage deliberation transcript, agent personas, and token breakdown |

### 3.7 Memory (Persistent Context Engine)
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/memory` | List structured facts and vector memory entries filtered by scope (`global`, `project`, `conversation`) |
| `POST` | `/api/v1/memory` | Create a new memory entry, generate embeddings, and index in `pgvector` |
| `POST` | `/api/v1/memory/query` | Execute hybrid semantic + keyword retrieval with similarity scores and token budget accounting |
| `PATCH` | `/api/v1/memory/:id` | Update memory content, pin/unpin status, or trust level |
| `DELETE` | `/api/v1/memory/:id` | Purge a memory entry and its vector embeddings |

### 3.8 Research & VectorBrowse Integration (Synthesis Powered by `DexModelGateway`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/vectorbrowse/plugins` | List synchronized VectorBrowse search plugins and `!bang` category mappings |
| `POST` | `/api/v1/command/parse` | Parse a unified command input supporting VectorBrowse `/slash`, `!bang`, and Dex module triggers |
| `POST` | `/api/v1/vectorbrowse/import` | Validate and import a VectorBrowse JSON configuration backup (`userPlugins`, `builtinOverrides`) |
| `POST` | `/api/v1/research/runs/stream` | **(SSE)** Execute a deep web research workflow using VectorBrowse query fanout and `DexModelGateway` (`featureContext: 'research_synthesis'`) |

### 3.9 Studio (Powered by `DexModelGateway`)
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/studio/documents` | List Studio documents and code/spec artifacts in the active project |
| `POST` | `/api/v1/studio/documents` | Create a new Studio artifact with initial revision snapshot |
| `POST` | `/api/v1/studio/documents/:id/transform/stream` | **(SSE)** Apply an AI-assisted inline diff transformation to a selected range via `DexModelGateway` (`featureContext: 'studio'`) |

---

## 4. Normalized Server-Sent Events (SSE) Protocol

All streaming endpoints emit newline-delimited SSE frames where `data` is a JSON-serialized `DexStreamEvent`:

```typescript
export type DexStreamEvent =
  | {
      type: 'stream.start';
      runId: string;
      module: 'chat' | 'arena' | 'council' | 'judge_ai' | 'research_synthesis' | 'studio';
      timestamp: string;
    }
  | {
      type: 'candidate.delta';
      runId: string;
      candidateId: string; // e.g., 'primary' in chat, 'candidate_a' in blind arena, 'agent_critic' in council
      channel: 'content' | 'reasoning';
      delta: string;
    }
  | {
      type: 'stage.transition';
      runId: string;
      stage: 'proposal' | 'critique' | 'synthesis' | 'search_fanout' | 'citation_verify';
      status: 'started' | 'completed';
      summary?: string;
    }
  | {
      type: 'candidate.metrics';
      runId: string;
      candidateId: string;
      metrics: {
        ttftMs: number | null;
        totalLatencyMs: number;
        promptTokens: number | null;
        completionTokens: number | null;
        estimatedCostUsd: number | null; // Reported by OpenRouter or calculated from verified pricing; null if unknown
      };
    }
  | {
      type: 'stream.error';
      runId: string;
      candidateId?: string;
      code:
        | 'AUTHENTICATION_ERROR'
        | 'INSUFFICIENT_CREDITS'
        | 'RATE_LIMITED'
        | 'INVALID_REQUEST'
        | 'MODEL_UNAVAILABLE'
        | 'UPSTREAM_TIMEOUT'
        | 'PROVIDER_OVERLOADED'
        | 'CONTENT_MODERATION'
        | 'UPSTREAM_ERROR';
      message: string;
      recoverable: boolean;
    }
  | {
      type: 'stream.done';
      runId: string;
      timestamp: string;
    };
```
