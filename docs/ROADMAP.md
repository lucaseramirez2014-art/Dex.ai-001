# DEX.AI | DEVELOPMENT ROADMAP & MILESTONE PLAN

**Document Status:** Approved Foundation v1.1.0 (OpenRouter Primary Model Gateway Update)  
**Execution Strategy:** 6 Sequential Milestones with Strict Quality Gates

---

## Overview

Development of Dex.ai is organized into **six milestones (001 through 006)**. Each milestone delivers a vertically integrated, testable capability layer without accumulating technical debt or fake placeholder functionality.

```mermaid
flowchart LR
    M1["001: Foundation"] --> M2["002: Intelligence Engine"]
    M2 --> M3["003: Arena & Judge AI"]
    M3 --> M4["004: Council & Memory"]
    M4 --> M5["005: Research & Studio"]
    M5 --> M6["006: Release Hardening"]
```

---

## Milestone 001: Foundation (Completed)

**Objective:** Establish the monorepo structure, VectorBrowse-aligned design system, application shell, Dex-owned Model Gateway abstraction with OpenRouter as primary default, authentication/encryption architecture, and PostgreSQL + `pgvector` database foundation.

### Deliverables
- **Repository & Toolchain Setup:**
  - Monorepo workspace configuration (`apps/web`, `apps/api`, `apps/worker`, and 9 domain `packages/*`).
  - Shared TypeScript strict configurations (`packages/config`), Zod validation schemas (`packages/validation`), and Vitest test harness.
- **Design System & UI Primitives (`@dex-ai/design-system`, `@dex-ai/ui`):**
  - Implementation of VectorBrowse's exact dark technical charcoal (`#0e0f12`, `#131519`, `#181a20`) and Electric Orange (`#FF7A00`) token system, light mode support, `Space Grotesk` + `Inter` + `SF Mono` typography, and compact/comfortable density modes.
- **Dex-Owned Model Gateway Foundation (`@dex-ai/model-gateway`):**
  - `DexModelGateway` router establishing **OpenRouter** (`OpenRouterProviderAdapter`) as the primary v0.1.0 gateway while protecting against provider lock-in via the `ModelProviderAdapter` interface and per-model route overrides.
  - Official OpenRouter catalog normalizer (`normalizeOpenRouterCatalogModel`) that preserves nullable pricing and capability metadata without inventing figures.
  - Deterministic provider error normalizer (`normalizeProviderError`), timeout handling, exponential retry backoff, and privacy-safe telemetry logging (`buildPrivacySafeGatewayLog`).
- **Application Shell (`apps/web`):**
  - 250px left navigation sidebar, module switcher (Chat, Arena, Council, Research, Studio, Memory, Model Hub), command bar prompt shell, and system overview dashboard.
- **Security & Database Architecture (`apps/api`, `@dex-ai/database`, `infrastructure/`):**
  - AES-256-GCM BYOK credential vault, RBAC tenant context middleware, privacy-safe `gateway_request_telemetry` DDL, and complete PostgreSQL 16 + `pgvector` migrations.

---

## Milestone 002: Intelligence Engine (Next Active Milestone)

**Objective:** Connect the live OpenRouter streaming pipeline, persist conversations in PostgreSQL, and deliver the interactive AI Chat workspace and centralized Model Hub UI.

### Deliverables
- **OpenRouter Live Integration & Model Gateway Hardening (`@dex-ai/model-gateway`, `apps/api`):**
  - End-to-end streaming inference via `OpenRouterProviderAdapter` (`POST https://openrouter.ai/api/v1/chat/completions`) using platform `OPENROUTER_API_KEY` or decrypted user BYOK OpenRouter credentials.
  - Scheduled and on-demand catalog synchronization from `GET https://openrouter.ai/api/v1/models` persisted into the `models_catalog` PostgreSQL table.
  - Configurable role model resolution (`DEX_DEFAULT_CHAT_MODEL_ID`, `DEX_DEFAULT_JUDGE_MODEL_ID`, `DEX_DEFAULT_SYNTHESIS_MODEL_ID`) with zero hardcoded model IDs in UI components.
  - Pluggable adapter hooks ready for future direct OpenAI, Anthropic, Google, local Ollama/vLLM, and Dex-hosted inference endpoints.
- **Centralized Model Hub UI (`apps/web`):**
  - Searchable, filterable Model Hub displaying verified model name, upstream provider, model identifier, context window (where available), supported input/output modalities, tool-calling support, availability status, and verified pricing metadata (never fabricated).
  - Encrypted BYOK credential management modal for OpenRouter and future direct provider keys.
- **AI Chat Workspace (`apps/web`, `apps/api`):**
  - Real-time streaming chat UI with reasoning block expansion, conversation persistence, thread forking, inline `/model` switching, and live TTFT/token/cost telemetry badges.

### Exit Criteria
- End-to-end streaming chat and live Model Hub catalog synchronization operate cleanly through `DexModelGateway -> OpenRouterProviderAdapter` with verified AES-256-GCM BYOK support and zero frontend credential exposure.

---

## Milestone 003: Arena & Judge AI

**Objective:** Deliver side-by-side concurrent model comparisons, blind evaluations, automated Judge AI scoring, voting workflows, and empirical model leaderboards powered by `DexModelGateway`.

### Deliverables
- **Concurrent Fanout Multiplexer (`@dex-ai/orchestrator`):**
  - Parallel dispatch of a single prompt + shared context across 2 to 4 models simultaneously through `DexModelGateway` (`featureContext: 'arena'`) over a multiplexed SSE connection.
  - Per-candidate cancellation, error isolation (one slow/rate-limited model never blocks the others), and synchronized telemetry capture.
- **Blind Evaluation, Voting & Judge AI:**
  - Server-side identity masking (`Model A` vs. `Model B`) during streaming.
  - Optional **Judge AI** evaluation (`featureContext: 'judge_ai'`, routed via `DexModelGateway` using `DEX_DEFAULT_JUDGE_MODEL_ID`) providing structured rubric critiques alongside human voting (`A wins`, `B wins`, `Tie`, `Both bad`).
- **Personal & Workspace Leaderboards:**
  - ELO / Bradley-Terry rating calculation and latency-vs-win-rate analytics in the Arena dashboard.

### Exit Criteria
- Users can execute `!arena` fanout queries across any 2–4 models in the Model Hub, receive optional Judge AI evaluations, vote blindly, reveal identities, and inspect aggregated win-rate metrics.

---

## Milestone 004: Council and Memory

**Objective:** Enable collaborative multi-agent deliberation workflows (Council) routed through `DexModelGateway` and persistent, user-controlled semantic and structured context (Memory).

### Deliverables
- **Council Orchestration Engine (`@dex-ai/orchestrator`):**
  - Multi-stage deliberation topologies: *Independent Proposal -> Peer Critique -> Chairman Synthesis* routed via `DexModelGateway` (`featureContext: 'council'`).
  - Configurable agent personas assignable to any model in the Model Hub.
  - Strict token budget caps, stage timeouts, and an interactive Council Timeline UI.
- **Memory Engine (`@dex-ai/memory`):**
  - Three-tier memory scoping (`global`, `project`, `conversation`).
  - Document and fact ingestion pipeline with semantic chunking and `pgvector` HNSW indexing.
  - Interactive **Memory Inspector Drawer** allowing users to view, pin, edit, or exclude specific memories before prompt execution.

### Exit Criteria
- A multi-model Council session completes a 3-stage deliberation via `DexModelGateway` within token budget limits while accurately retrieving and citing pinned Project Memory facts.

---

## Milestone 005: Research and Studio

**Objective:** Integrate VectorBrowse search intelligence with `DexModelGateway` synthesis for citation-backed deep web research, and launch the Studio split-screen artifact creation workspace.

### Deliverables
- **VectorBrowse SDK & Research Synthesis (`@dex-ai/vectorbrowse-sdk`):**
  - Compatibility with VectorBrowse plugin definitions (`default.json` and custom user JSON imports) and `!bang` multi-search categories (`!dev`, `!search`, `!media`).
  - SSRF-hardened web content retrieval, clean Markdown extraction, and automated source deduplication.
  - Deep Research synthesis routed through `DexModelGateway` (`featureContext: 'research_synthesis'`, using configurable `DEX_DEFAULT_SYNTHESIS_MODEL_ID`) producing reports with clickable inline citations (`[1]`, `[2]`).
- **Studio Creation Workspace:**
  - Split-screen canvas for code, technical specs, and structured documents powered by `DexModelGateway` (`featureContext: 'studio'`).
  - Surgical inline selection transformations with versioned revision history and side-by-side diff inspection.

### Exit Criteria
- Users can import their VectorBrowse plugin config, trigger a multi-source Research run synthesized via `DexModelGateway` with verified inline citations, and iterate on the resulting artifact inside Studio.

---

## Milestone 006: Release Hardening

**Objective:** Prepare Dex.ai for production beta deployment with comprehensive security auditing, load testing, observability, and documentation.

### Deliverables
- **Security Hardening:**
  - Penetration testing of tenant isolation (RLS verification), prompt-injection boundary testing, SSRF fuzzing on Research endpoints, and credential rotation drills.
- **Testing & Quality Assurance:**
  - Comprehensive Vitest unit and integration test suites across all packages, contract tests for `DexModelGateway` adapters, and E2E Playwright journeys for all 7 modules.
- **Performance & Observability:**
  - Privacy-safe gateway telemetry dashboards, PostgreSQL query plan optimization, and production deployment runbooks.

### Exit Criteria
- Zero high/critical security findings, >85% test coverage on core domain packages, p95 gateway routing overhead <25ms, and successful staging deployment sign-off.
