# DEX.AI | PRODUCT VISION & ECOSYSTEM STRATEGY

**Document Status:** Approved Foundation v1.0.0  
**Target Platform:** Dex.ai Multi-Model AI SaaS Platform  
**Ecosystem Sibling:** VectorBrowse (High-Velocity Search Command Bar & Browser Extension)

---

## 1. Executive Summary

**Dex.ai** is a production-oriented, multi-model AI SaaS platform designed for developers, technical researchers, analysts, and creative professionals who require more than a single-provider chatbot or a thin API wrapper.

While standard conversational AI interfaces trap users inside one vendor's model behavior, context window, and tool ecosystem, Dex.ai unifies **multi-provider intelligence, empirical side-by-side model evaluations (Arena), collaborative multi-agent workflows (Council), deep citation-backed web research (powered by VectorBrowse), persistent user-controlled memory, and structured artifact creation (Studio)** into a single high-velocity technical workspace.

Dex.ai is engineered as the flagship web application sibling to **VectorBrowse**. Where VectorBrowse owns the browser navigation and search command layer (`Cmd+Shift+K`, omnibox `vb`, slash commands `/yt`, and multi-search bangs `!dev`), Dex.ai owns the deep synthesis, multi-agent reasoning, model benchmarking, and persistent workspace layer.

---

## 2. Core Product Philosophy

1. **Multi-Model by Default, Not by Afterthought:** Every workflow in Dex.ai treats AI models as interchangeable, benchmarkable, and composable primitives. Users can route a single prompt to one model, pit two models against each other blindly in Arena, or assemble a heterogeneous Council of models from Anthropic, OpenAI, Google, xAI, and self-hosted endpoints.
2. **High-Velocity Command-First UX:** Inheriting VectorBrowse's keyboard-driven DNA (`#FF7A00` electric orange accents, dark technical charcoal surfaces, slash commands, and `!bang` fanouts), Dex.ai eliminates click-heavy navigation in favor of instant command shells and dense, high-signal interfaces.
3. **Verifiable Intelligence & Zero Black Boxes:** Users retain explicit visibility into token consumption, latency metrics (Time-to-First-Token, tokens/sec), exact system prompts, active memory injections, and verified source citations.
4. **Sovereign Memory & Strict Isolation:** Context is not trapped in ephemeral chat threads. Users curate structured project and personal memory scopes that can be selectively attached to any model, Arena match, or Council session.
5. **Path to Proprietary Inference:** While supporting external commercial and open-weight providers on Day 1 via a unified Model Gateway, Dex.ai's telemetry, evaluation data, and gateway abstractions are designed to seamlessly integrate proprietary Dex.ai fine-tuned models and dedicated inference clusters in future phases.

---

## 3. The Seven Defining Capabilities

### 3.1 AI Chat (Multi-Provider Conversational Workspace)
- **Unified Streaming Interface:** Real-time token streaming with normalized reasoning/thinking blocks, LaTeX math rendering, syntax-highlighted code execution previews, and multi-modal attachments.
- **Inline Model Switching & Forking:** Switch providers mid-conversation or fork a conversation at any turn to test how a different model responds to the exact same context history.
- **Slash & Bang Command Grammar:** First-class support for `/model`, `/memory`, `/research`, and `!council` directly inside the prompt composer.

### 3.2 Arena (Side-by-Side Model Comparisons & Blind Evaluations)
- **Concurrent Fanout Execution:** Inspired by VectorBrowse's `!bang` multi-search, users can dispatch a single prompt simultaneously across 2 to 4 models in parallel split-pane views.
- **Blind Evaluation Mode:** Masks model identities (`Model A` vs. `Model B`) until the user casts a judgment vote (`A is better`, `B is better`, `Tie`, `Both are bad`), preventing brand bias.
- **Automated LLM-as-a-Judge & Telemetry:** Captures side-by-side latency (TTFT, total duration), token cost, and optional rubric-based scoring to build personalized and workspace-wide ELO leaderboards showing which model performs best on the user's actual tasks.

### 3.3 Council (Collaborative Multi-Agent Synthesis)
- **Structured Multi-Model Deliberation:** Instead of relying on a single model's zero-shot answer, Council orchestrates multiple models assigned to specialized personas and cognitive roles (e.g., *Lead Architect*, *Security Auditor*, *Skeptical Critic*, *Synthesizer*).
- **Deliberation Topologies:**
  - *Debate & Critique:* Models draft independent proposals, critique each other's blind spots, and converge via a Chairman/Synthesizer model.
  - *Hierarchical Decomposition:* A planner model breaks a complex objective into sub-tasks, dispatches them to specialized worker models, and validates the assembled output.
- **Shared Task Context:** All Council members read from and write to a bounded, auditable shared scratchpad with strict loop and budget caps.

### 3.4 Research (Deep Web & Ecosystem Research via VectorBrowse)
- **Multi-Source Query Decomposition:** Takes a research question, generates targeted search queries across categories (`!dev`, `!search`, academic, documentation), and retrieves structured web content.
- **VectorBrowse Ecosystem Integration:** Connects with VectorBrowse plugin definitions, custom search patterns, and optional browser-assisted context capture via the `@dex-ai/vectorbrowse-sdk`.
- **Citation-Backed Reports:** Every factual claim in a Research synthesis is linked to verifiable inline citations with source domain badges, publication metadata, and raw snippet inspection.

### 3.5 Studio (AI-Assisted Coding, Writing & Artifact Creation)
- **Split-Screen Artifact Canvas:** Moves beyond linear chat bubbles into a persistent side-by-side workspace for drafting code modules, technical specifications, markdown documents, and structured data schemas.
- **Targeted Inline Transformations:** Highlight a specific function or paragraph to request surgical diffs, refactoring, tone adjustments, or test generation without regenerating the entire document.
- **Versioned Artifact History:** Every Studio revision is snapshotted, allowing instant diff comparisons and rollbacks.

### 3.6 Memory (Persistent, User-Controlled Context Engine)
- **Three-Tier Memory Hierarchy:**
  1. *Ephemeral Session Context:* Current conversation turns and active scratchpad.
  2. *Project / Workspace Memory:* Pinned architectural rules, domain glossaries, coding conventions, and uploaded reference documents scoped to a specific project.
  3. *Global User Memory:* Explicit user preferences and profile facts carried across the platform.
- **Transparent & Auditable:** Memory is never a hidden black box. Users can inspect, edit, pin, disable, or purge every semantic vector chunk (`pgvector`) or structured fact injected into a prompt.

### 3.7 Model Hub (Discovery, Configuration & Provider Management)
- **Provider Registry & BYOK Support:** Manage platform-provided credits alongside Bring-Your-Own-Key (BYOK) credentials (encrypted at rest via AES-256-GCM envelope encryption) for OpenAI, Anthropic, Google Gemini, xAI, OpenRouter, Ollama, and vLLM/TGI custom endpoints.
- **Capability Matrix & Parameter Profiles:** Filter models by context window, tool-calling support, vision capabilities, reasoning tokens, and cost per million tokens. Save reusable inference presets (temperature, top_p, system instructions, reasoning effort).

---

## 4. Sibling Relationship with VectorBrowse

| Dimension | VectorBrowse (Existing Product) | Dex.ai (New Sibling Platform) |
| :--- | :--- | :--- |
| **Primary Form Factor** | Manifest V3 Chrome Extension (`newtab`, `popup`, `control-panel`, `omnibox`) | Full-Stack Web SaaS Application (`apps/web`, `apps/api`, `apps/worker`) |
| **Core Value Proposition** | High-velocity browser command bar, instant URL/plugin routing, `!bang` multi-tab fanout | Multi-model AI reasoning, Arena benchmarking, Council deliberation, Research, Studio, Memory |
| **Visual Identity** | Dark technical charcoal (`#0e0f12`), Electric Orange (`#FF7A00`), `Space Grotesk` + `Inter` + `SF Mono` | Shares the exact same color tokens, typography scale, dark-first technical precision, and component DNA |
| **Interaction Grammar** | `/keyword <query>`, `!bang <query>`, `Cmd+K` launcher | `/model`, `/memory`, `!arena`, `!council`, `Cmd+K` global command palette |
| **Data & Deployment** | 100% Client-Side (`chrome.storage.local`), zero backend | Independent cloud deployment, Fastify API, PostgreSQL + `pgvector`, Redis job queues |
| **Integration Bridge** | Exports search plugin JSON schemas & dispatches "Send to Dex.ai Research" actions | Consumes VectorBrowse plugin schemas and search routing rules via `@dex-ai/vectorbrowse-sdk` |

---

## 5. Target User Personas

1. **Staff / Principal Engineers & Architects:** Use *Council* to stress-test system designs from multiple adversarial perspectives, *Arena* to evaluate coding models on proprietary snippets, and *Studio* to iterate on specs and code.
2. **Technical & Market Researchers:** Use *Research* + *VectorBrowse* to fan out queries across technical documentation, GitHub, Reddit, and primary web sources, synthesizing citation-backed reports stored in *Project Memory*.
3. **AI Power Users & Builders:** Use *Model Hub* to connect multiple API keys and local endpoints, compare model latency/quality empirically, and eliminate vendor lock-in.

---

## 6. Non-Goals (What Dex.ai is NOT)

- **Not a generic consumer novelty bot:** No cluttered gimmicks, cartoon avatars, or opaque prompt rewriting that hides what the models are actually doing.
- **Not coupled to VectorBrowse's runtime:** VectorBrowse remains a fast, 100% client-side Chrome extension. Dex.ai never forces VectorBrowse to become a bloated extension, and Dex.ai functions completely independently on the web even if the user does not have the VectorBrowse extension installed.
