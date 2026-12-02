# DEX.AI | ARCHITECTURAL DECISION RECORDS (ADRs)

**Document Status:** Approved Foundation v1.1.0 (Added ADR-007: OpenRouter as Primary Model Gateway)  
**Purpose:** Record foundational technical decisions, context, alternatives considered, and consequences.

---

## ADR-001: Preserve Product Independence Between VectorBrowse and Dex.ai

- **Status:** Accepted
- **Context:** VectorBrowse v1.3.0 is a fast, 100% client-side Manifest V3 Chrome extension using `chrome.storage.local` and `chrome.omnibox`. Dex.ai is a multi-model AI SaaS platform requiring server-side credential vaults, multi-provider streaming, persistent vector databases, and multi-agent orchestration.
- **Decision:** Keep VectorBrowse and Dex.ai as independent products with separate repositories, separate deployments, and zero runtime coupling. Share visual design DNA (`@dex-ai/design-system`) and integrate explicitly via `@dex-ai/vectorbrowse-sdk` (supporting JSON plugin schema import/export, `!bang` grammar parity, and deep-link research handoffs).
- **Alternatives Considered:**
  - *Embed Dex.ai directly inside the VectorBrowse Chrome extension:* Rejected because a Chrome extension should not hold heavy SaaS dependencies, and Dex.ai must be accessible as a full web platform on any device or browser.
  - *Merge VectorBrowse into Dex.ai's backend:* Rejected because VectorBrowse's core value proposition includes zero-latency local execution and 100% client-side privacy for everyday browser navigation.
- **Consequences:** Both products remain lean and focused on their core strength while users enjoy a unified visual and command-grammar ecosystem.

---

## ADR-002: Adopt a Modular Monorepo with npm Workspaces and Shared TypeScript Packages

- **Status:** Accepted
- **Context:** Dex.ai encompasses a React web application, a Fastify API server, an asynchronous worker service, and domain logic for model routing, multi-agent orchestration, vector memory, and VectorBrowse integration.
- **Decision:** Structure `dex-ai/` as a single monorepo using native `npm workspaces` separated into `apps/{web,api,worker}` and `packages/{config,validation,design-system,ui,database,model-gateway,orchestrator,memory,vectorbrowse-sdk}`.
- **Alternatives Considered:**
  - *Polyrepo (separate repositories per service/package):* Rejected due to version synchronization friction and inability to share end-to-end TypeScript + Zod contracts atomically.
  - *Microservices per product module (separate services for Chat, Arena, Council, Studio):* Rejected as premature infrastructure complexity that adds network latency and operational overhead during Milestones 001–005.
- **Consequences:** Changes to Zod contracts in `@dex-ai/validation` or stream protocols in `@dex-ai/model-gateway` are typechecked atomically across frontend and backend in a single command.

---

## ADR-003: Standardize on Fastify + Multiplexed Server-Sent Events (SSE) for AI Streaming

- **Status:** Accepted
- **Context:** AI Chat, Arena (2–4 concurrent models), Council (multi-stage agent deliberation), and Research all require low-latency real-time streaming from the server to the browser, along with clean cancellation when a user aborts a generation.
- **Decision:** Use **Fastify** for `apps/api` and **Server-Sent Events (`text/event-stream`)** over standard HTTP POST/GET streams with a normalized `DexStreamEvent` envelope (including `candidateId` multiplexing for Arena and Council).
- **Alternatives Considered:**
  - *WebSockets (`ws` / `Socket.IO`):* Rejected because LLM inference is predominantly unidirectional (request payload -> streamed token response), and HTTP SSE works seamlessly with standard load balancers, HTTP/2 multiplexing, auth headers, and native `AbortController` without stateful socket sticky-session complexity.
- **Consequences:** Simplified connection lifecycle, deterministic backpressure handling, and ability to stream 4 concurrent Arena models over a single multiplexed HTTP stream.

---

## ADR-004: Use PostgreSQL 16 + `pgvector` as the Unified Relational and Semantic Data Store

- **Status:** Accepted
- **Context:** Dex.ai needs ACID transactions for users, workspaces, encrypted credentials, Arena votes, and audit logs, as well as high-performance vector similarity search (`cosine distance`) for the Memory and Research RAG subsystems.
- **Decision:** Use **PostgreSQL 16+ with the `pgvector` extension** (HNSW indexing) as the single primary database for both relational records and vector embeddings.
- **Alternatives Considered:**
  - *Dedicated external vector database (Pinecone, Qdrant, Weaviate) alongside PostgreSQL:* Rejected because splitting relational metadata (`workspace_id`, `user_id`, `project_id`, `pinned`) and vector embeddings across two separate databases introduces dual-write consistency bugs and weakens strict multi-tenant Row-Level Security (RLS) filtering.
- **Consequences:** Transactional consistency between memory metadata and vector embeddings, single-query hybrid search (`WHERE workspace_id = $1 ORDER BY embedding <=> $2`), and drastically simpler operational footprint.

---

## ADR-005: AES-256-GCM Envelope Encryption for Server-Side Provider Credential Vault

- **Status:** Accepted
- **Context:** Power users in Dex.ai's Model Hub can configure Bring-Your-Own-Key (BYOK) API credentials for OpenRouter and future direct providers. Compromise of a database snapshot must never expose usable plaintext API keys.
- **Decision:** Encrypt all provider credentials server-side using **AES-256-GCM** authenticated encryption prior to database persistence, storing `ciphertext_b64`, `iv_b64` (96-bit random nonce), `auth_tag_b64` (128-bit integrity tag), `key_version` (for zero-downtime master key rotation), and a non-sensitive `masked_hint` (`sk-or-...4812`).
- **Alternatives Considered:**
  - *Client-side `localStorage` key storage:* Strictly forbidden by our security requirements (exposes keys to XSS and browser extensions, and forces client-direct provider calls).
  - *Deterministic symmetric encryption without per-record IV/AuthTag:* Rejected due to lack of ciphertext integrity verification and pattern leakage.
- **Consequences:** Strong cryptographic protection at rest, tamper detection on every decryption, and zero plaintext exposure to the frontend.

---

## ADR-006: Unified Ecosystem Design Tokens Bridging VectorBrowse and Dex.ai

- **Status:** Accepted
- **Context:** VectorBrowse v1.3.0 has an established visual identity in `app.css` and `control-panel.css` featuring dark technical charcoal (`#0e0f12`, `#131519`, `#181a20`), Electric Orange (`#FF7A00`), `Space Grotesk` display headers, `Inter` body text, and `SF Mono` technical telemetry.
- **Decision:** Extract VectorBrowse's exact CSS custom properties and visual conventions into `@dex-ai/design-system` and map them to Tailwind CSS variables and reusable `@dex-ai/ui` React primitives.
- **Alternatives Considered:**
  - *Adopt a generic stock shadcn/ui monochrome or purple AI palette:* Rejected because VectorBrowse explicitly migrated *away* from purple (`#8B7CFF` / `#7c6af7` -> `#FF7A00`) to establish its signature high-velocity Electric Orange brand identity.
- **Consequences:** Dex.ai immediately looks and feels like a purposeful, high-craft sibling product to VectorBrowse.

---

## ADR-007: Establish OpenRouter as the Primary v0.1.0 Model Gateway Behind the Dex-Owned `DexModelGateway` Abstraction

- **Status:** Accepted
- **Context:** Dex.ai's core product capabilities (**AI Chat**, **Arena**, **Council**, **Judge AI**, **Research synthesis**, **Studio**, and **Model Hub**) require access to dozens of frontier and specialized models across Anthropic, OpenAI, Google, xAI, Meta, and Mistral. Building and maintaining separate vendor-specific billing, auth, and streaming integrations before validating core product workflows slows down velocity. However, calling a third-party aggregator directly from application features would create severe vendor lock-in and prevent us from seamlessly introducing direct provider connections, local inference (Ollama/vLLM), or proprietary Dex-hosted inference clusters in the future.
- **Decision:**
  1. **OpenRouter as Primary Default Gateway:** Adopt the official OpenRouter API (`https://openrouter.ai/api/v1`) as the default provider infrastructure (`DEX_PRIMARY_MODEL_PROVIDER=openrouter`) for Dex.ai v0.1.0.
  2. **Strict Internal Gateway Boundary (`DexModelGateway`):** All Dex.ai product features and orchestrators communicate exclusively with our internal `DexModelGateway` class (`@dex-ai/model-gateway`), never directly with OpenRouter endpoints or schemas.
  3. **Pluggable `ModelProviderAdapter` Registry & Per-Model Routing:** `DexModelGateway` routes requests through `ModelProviderAdapter` implementations (`OpenRouterProviderAdapter` by default, with `registerProviderAdapter()` and `setModelRouteOverride(modelId, providerId)` hooks for future direct OpenAI, direct Anthropic, direct Google, local inference, and Dex-hosted models).
  4. **Zero Hardcoded Model IDs & Zero Fabricated Metadata:** Default models for chat, judging, and synthesis are configured via environment/config (`DEX_DEFAULT_CHAT_MODEL_ID`, `DEX_DEFAULT_JUDGE_MODEL_ID`, `DEX_DEFAULT_SYNTHESIS_MODEL_ID`). The centralized Model Hub populates context windows, modalities, tool-calling flags, and pricing strictly from verified upstream catalog discovery (`GET /api/v1/models`), leaving unknown fields explicitly as `null`.
  5. **Privacy-Safe Gateway Logging:** Gateway request telemetry (`buildPrivacySafeGatewayLog` / `gateway_request_telemetry`) records latency, TTFT, token counts, cost, and error codes while never retaining raw prompt or completion strings.
- **Alternatives Considered:**
  - *Call OpenRouter directly from Chat, Arena, Council, and Studio route handlers:* Rejected because it scatters OpenRouter-specific payload structures, headers, and error formats across the entire codebase, creating tight vendor lock-in.
  - *Build 5 separate direct provider adapters before launching v0.1.0:* Rejected because OpenRouter provides immediate multi-model breadth and unified `/api/v1/models` metadata discovery for v0.1.0 while our `ModelProviderAdapter` interface preserves 100% architectural freedom to add direct and self-hosted adapters incrementally.
- **Consequences:** Immediate access to the entire frontier model ecosystem for AI Chat, Arena, Council, Judge AI, Research, and Studio in v0.1.0, combined with complete architectural independence to route specific models to direct APIs or proprietary Dex inference clusters at any time.
