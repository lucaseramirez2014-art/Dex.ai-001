# DEX.AI | SYSTEM ARCHITECTURE & BOUNDARIES

**Document Status:** Approved Foundation v1.1.0 (OpenRouter Primary Model Gateway Update)  
**Scope:** Monorepo Architecture, Service Boundaries, Dex-Owned Model Gateway, Data Flow, and Ecosystem Integration

---

## 1. Architectural Overview & Core Principles

Dex.ai is designed as a **modular monorepo** that enforces strict separation of concerns between presentation, API transport, domain orchestration, the Dex-owned Model Gateway, asynchronous background processing, and persistence.

### 1.1 Fundamental Boundaries
1. **Product Independence from VectorBrowse:** Dex.ai and VectorBrowse have completely separate repositories, deployments, configurations, and lifecycles. VectorBrowse is a client-side Manifest V3 extension; Dex.ai is a cloud-native full-stack web platform. Integration occurs strictly through versioned contracts and APIs defined in `@dex-ai/vectorbrowse-sdk`.
2. **Modular Monolith First, Distributed Where Justified:** To avoid premature microservice sprawl while maintaining horizontal scalability, Dex.ai deploys as three runtime targets sharing typed internal packages:
   - `apps/web`: React + TypeScript + Vite SPA frontend.
   - `apps/api`: Stateless Node.js + Fastify HTTP/SSE server handling authentication, request validation, real-time token streaming, and CRUD operations.
   - `apps/worker`: Background Node.js worker process (backed by Redis/BullMQ when enabled) for long-running multi-step Research crawls, document embedding pipelines, and asynchronous Council deliberations.
3. **Dex-Owned Model Gateway Abstraction (`@dex-ai/model-gateway`) with OpenRouter as Primary Default:**
   - **OpenRouter is the primary default provider infrastructure for Dex.ai v0.1.0**, delivering unified access to models across Anthropic, OpenAI, Google, xAI, Meta, Mistral, and open-weight families through a single authenticated integration.
   - **Zero Direct Feature-to-Provider Coupling:** Application features (**AI Chat**, **Arena**, **Council**, **Judge AI**, **Research synthesis**, and **Studio AI**) **never** call OpenRouter or any external provider SDK directly. Every feature dispatches a canonical `GatewayInferenceRequest` to `DexModelGateway` (`@dex-ai/model-gateway`).
   - **Zero Provider Leakage to the Client:** The frontend (`apps/web`) never communicates directly with OpenRouter or any external AI provider, and never holds raw provider API keys.
   - **No Hardcoded Model Identifiers:** Default role models (`DEX_DEFAULT_CHAT_MODEL_ID`, `DEX_DEFAULT_JUDGE_MODEL_ID`, `DEX_DEFAULT_SYNTHESIS_MODEL_ID`) are injected via `@dex-ai/config` and dynamically discovered via the Model Hub catalog sync.

---

## 2. High-Level System Topology

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer"]
        WebApp["apps/web (React + Vite + Tailwind)"]
        VBExt["VectorBrowse Chrome Extension (Optional Sibling)"]
    end

    subgraph EdgeAPILayer ["API & Streaming Layer"]
        FastifyAPI["apps/api (Fastify HTTP + SSE Server)"]
        WorkerApp["apps/worker (Async Research & Embedding Worker)"]
    end

    subgraph CoreDomainPackages ["Internal Domain Packages (packages/*)"]
        Validation["@dex-ai/validation (Zod Contracts)"]
        ModelGateway["@dex-ai/model-gateway (DexModelGateway Abstraction)"]
        Orchestrator["@dex-ai/orchestrator (Arena, Judge AI & Council Engine)"]
        MemoryPkg["@dex-ai/memory (RAG + Context Assembler)"]
        VBSDK["@dex-ai/vectorbrowse-sdk (Search & Plugin Bridge)"]
        DatabasePkg["@dex-ai/database (PostgreSQL + pgvector Client)"]
    end

    subgraph GatewayAdapters ["ModelProviderAdapter Implementations"]
        ORAdapter["OpenRouterProviderAdapter (PRIMARY v0.1.0 DEFAULT)"]
        DirectAdapters["Future Direct Adapters (OpenAI / Anthropic / Google)"]
        HostedAdapters["Future Local & Dex-Hosted Inference Adapters"]
    end

    subgraph DataAndInfra ["Persistence & Infrastructure"]
        Postgres[("PostgreSQL 16 + pgvector")]
        Redis[("Redis (Rate Limits, Stream PubSub, Job Queue)")]
    end

    subgraph ExternalProviders ["External Inference & Search Infrastructure"]
        OpenRouterAPI["OpenRouter Unified API (https://openrouter.ai/api/v1)"]
        DirectAPIs["Direct Provider APIs / Self-Hosted Clusters"]
        WebSources["External Web / Search Engines"]
    end

    WebApp <-->|"HTTPS REST + SSE Streams"| FastifyAPI
    VBExt -.->|"Explicit API Handoff / Plugin Sync"| FastifyAPI

    FastifyAPI --> Validation
    FastifyAPI --> ModelGateway
    FastifyAPI --> Orchestrator
    FastifyAPI --> MemoryPkg
    FastifyAPI --> VBSDK
    FastifyAPI --> DatabasePkg

    WorkerApp --> Orchestrator
    WorkerApp --> MemoryPkg
    WorkerApp --> VBSDK
    WorkerApp --> DatabasePkg

    Orchestrator --> ModelGateway
    Orchestrator --> MemoryPkg
    Orchestrator --> VBSDK

    ModelGateway --> ORAdapter
    ModelGateway -.-> DirectAdapters
    ModelGateway -.-> HostedAdapters

    ORAdapter -->|"Server-Side Bearer Auth + Streaming SSE"| OpenRouterAPI
    DirectAdapters -.-> DirectAPIs
    HostedAdapters -.-> DirectAPIs

    DatabasePkg --> Postgres
    FastifyAPI --> Redis
    WorkerApp --> Redis
    VBSDK --> WebSources
```

---

## 3. Monorepo Package Architecture

The repository (`dex-ai/`) is organized into `apps/` (deployable runtime entrypoints) and `packages/` (shared domain libraries with explicit dependency boundaries):

```text
dex-ai/
├── apps/
│   ├── web/                  # React 18/19 + TypeScript + Vite + Tailwind CSS SPA
│   ├── api/                  # Fastify HTTP & Server-Sent Events (SSE) API Service
│   └── worker/               # Background job processor (Embeddings, Deep Research, Async Council)
├── packages/
│   ├── config/               # Shared TypeScript configs, environment loaders, default model roles
│   ├── validation/           # Canonical Zod schemas for API requests, Model Hub, and SSE events
│   ├── design-system/        # Ecosystem design tokens (Electric Orange #FF7A00, charcoal surfaces, CSS vars)
│   ├── ui/                   # Reusable React UI primitives (DexBrandMark, DexMetricCard, DexBadge)
│   ├── database/             # PostgreSQL + pgvector schema definitions, migrations, and repository layer
│   ├── model-gateway/        # DexModelGateway router, OpenRouterProviderAdapter, AES-256-GCM vault
│   ├── orchestrator/         # Execution engines for Arena (parallel fanout + Judge AI) and Council DAGs
│   ├── memory/               # Semantic chunking, embedding pipeline, hybrid retrieval, context budgeter
│   └── vectorbrowse-sdk/     # VectorBrowse plugin schema parser, `!bang` query expander, safe web fetcher
├── infrastructure/           # Docker Compose (Postgres + pgvector, Redis), SQL init scripts
└── docs/                     # Architectural, security, design, and API specifications
```

---

## 4. Deep Dive: Core Subsystems

### 4.1 The Dex-Owned Model Gateway (`@dex-ai/model-gateway`)
All AI capabilities in Dex.ai (**AI Chat**, **Arena**, **Council**, **Judge AI**, **Research synthesis**, and **Studio AI**) execute strictly through `DexModelGateway`:

1. **Primary OpenRouter Adapter (`OpenRouterProviderAdapter`):**
   - Communicates with the official OpenRouter API (`https://openrouter.ai/api/v1/chat/completions` and `GET /api/v1/models`).
   - Attaches server-side `Authorization: Bearer <key>`, `HTTP-Referer`, and `X-Title` headers.
   - Parses OpenRouter SSE streams (`data: {...}` frames, ignoring `: OPENROUTER PROCESSING` keep-alive comments), separating `delta.reasoning` and `delta.content` channels while capturing exact `usage` (`prompt_tokens`, `completion_tokens`, and OpenRouter's reported `cost` metadata when present).
2. **Protection Against Provider Lock-In (`ModelProviderAdapter` Contract):**
   - `DexModelGateway` maintains an internal adapter registry (`Map<ProviderId, ModelProviderAdapter>`) and a per-model routing table (`setModelRouteOverride(modelId, providerId)`).
   - In v0.1.0, `primaryProviderId` defaults to `'openrouter'`, routing all models (`anthropic/claude-3.7-sonnet`, `openai/gpt-4o`, `google/gemini-2.5-pro`, etc.) through `OpenRouterProviderAdapter`.
   - When direct OpenAI, direct Anthropic, direct Google Gemini, local inference (Ollama/vLLM), or proprietary Dex-hosted clusters are added in future milestones, they simply implement `ModelProviderAdapter` and register with `DexModelGateway`. Zero application or orchestrator code changes are required.
3. **Provider Error Normalization & Retry Policies:**
   - Upstream HTTP status codes and provider error payloads are normalized via `normalizeProviderError()` into deterministic `GatewayErrorCode` values (`AUTHENTICATION_ERROR`, `INSUFFICIENT_CREDITS`, `RATE_LIMITED`, `INVALID_REQUEST`, `MODEL_UNAVAILABLE`, `UPSTREAM_TIMEOUT`, `PROVIDER_OVERLOADED`, `CONTENT_MODERATION`, `UPSTREAM_ERROR`) with an explicit `retryable: boolean` flag and bounded exponential backoff (`computeRetryBackoffMs`).
4. **Timeouts & Cancellation:**
   - Every outbound request enforces `DEX_GATEWAY_TIMEOUT_MS` (default `30000ms`) via an `AbortController` linked to the client's downstream HTTP request lifecycle.
5. **Privacy-Preserving Request Telemetry (`buildPrivacySafeGatewayLog`):**
   - Logs request correlation IDs, `featureContext` (`chat`, `arena`, `council`, `judge_ai`, `research_synthesis`, `studio`), `gatewayProviderId`, `modelId`, message count, `ttftMs`, `totalLatencyMs`, token counts, and reported cost **without retaining raw user prompt text or completion outputs** in telemetry logs.

### 4.2 Centralized Model Hub Architecture
The Model Hub provides a single source of truth for model discovery, capabilities, and pricing:
- **Zero Fabricated Capabilities or Pricing:** Model descriptors (`ModelDescriptorSchema`) treat `contextWindowTokens`, `maxOutputTokens`, `supportsToolCalling`, and `pricing` (`promptUsdPerToken`, `completionUsdPerToken`, `promptUsdPerMillion`, `completionUsdPerMillion`) as explicitly nullable (`null` when unverified or omitted by upstream).
- **Live OpenRouter Catalog Sync (`normalizeOpenRouterCatalogModel`):** Fetches `GET https://openrouter.ai/api/v1/models` and maps official upstream fields (`id`, `name`, `context_length`, `architecture.input_modalities`, `supported_parameters`, `pricing.prompt`, `pricing.completion`, `top_provider.max_completion_tokens`) into validated `ModelDescriptor` records cached in memory and persisted to the `models_catalog` PostgreSQL table.

### 4.3 Arena, Judge AI & Council Orchestrator (`@dex-ai/orchestrator`)
- **Arena & Judge AI Engine:**
  - Dispatches 1 prompt across 2 to 4 models concurrently through `DexModelGateway` (`featureContext: 'arena'`).
  - Supports `blindMode: true` (`Model A` vs. `Model B`) and optional automated **Judge AI** evaluation (`featureContext: 'judge_ai'`, using configurable `DEX_DEFAULT_JUDGE_MODEL_ID`) that scores side-by-side completions against structured rubrics.
- **Council Engine:**
  - Executes multi-stage deliberation DAGs (`proposal -> critique -> synthesis`) across multiple models via `DexModelGateway` (`featureContext: 'council'`), enforcing strict token budget ceilings (`maxBudgetTokens`).

### 4.4 Memory (`@dex-ai/memory`) & VectorBrowse Research (`@dex-ai/vectorbrowse-sdk`)
- **Memory Engine:** Hybrid keyword + `pgvector` HNSW cosine similarity retrieval with strict tenant isolation and XML-delimited context injection.
- **Research & Studio:** Combines VectorBrowse `!bang` multi-source query fanout and SSRF-guarded content extraction with `DexModelGateway` (`featureContext: 'research_synthesis'` and `featureContext: 'studio'`).

---

## 5. Data Architecture (PostgreSQL + pgvector)

PostgreSQL 16+ with the `vector` extension serves as the primary system of record:
1. **Identity & Access:** `users`, `workspaces`, `workspace_members`
2. **Model Hub & Credentials:** `provider_credentials` (AES-256-GCM encrypted vault supporting `'openrouter'` as primary provider plus `'openai'`, `'anthropic'`, `'google'`, `'xai'`, `'local'`, `'dex_hosted'`), `models_catalog` (nullable pricing and capability metadata synced from OpenRouter)
3. **Conversational Core:** `projects`, `conversations`, `messages`
4. **Arena & Judge AI:** `arena_matches` (with `judge_model_id` and `judge_rationale`), `arena_candidates`
5. **Council Module:** `council_sessions`
6. **Memory Module:** `memory_entries` (`vector(1536)` with HNSW index)
7. **Research & Studio:** `research_runs` (with `synthesis_model_id`), `research_citations`, `studio_documents`
8. **Telemetry & Security Audit:** `gateway_request_telemetry` (privacy-safe latency/token/cost metrics without prompt retention), `audit_logs`
