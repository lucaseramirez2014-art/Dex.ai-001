# DEX.AI | SECURITY ARCHITECTURE & THREAT MODEL

**Document Status:** Approved Foundation v1.1.0 (OpenRouter Primary Model Gateway Update)  
**Classification:** Core Engineering Mandate — Non-Negotiable Controls

---

## 1. Security Philosophy

Dex.ai processes sensitive intellectual property, proprietary source code, internal research queries, and third-party AI provider credentials (including OpenRouter and direct provider BYOK keys). Security is enforced through **defense-in-depth, zero-trust tenant isolation, cryptographic credential protection, privacy-preserving gateway logging, and strict boundary sandboxing** around AI agents and external web content.

---

## 2. Foundational Security Controls

### 2.1 Server-Side OpenRouter & Provider API Credential Management
- **Zero Client Exposure:** Neither the platform's `OPENROUTER_API_KEY` nor user-supplied BYOK credentials (for OpenRouter, OpenAI, Anthropic, Google, xAI, or custom endpoints) are **ever** sent to `apps/web`, never bundled into Vite client assets (`VITE_*` prefixes are prohibited for secrets), never stored in `localStorage` or cookies, and never logged in plaintext.
- **Envelope Encryption at Rest:** User-supplied provider API keys stored in the `provider_credentials` PostgreSQL table are encrypted using **AES-256-GCM** with:
  - A master Key Encryption Key (KEK) injected strictly via server environment / KMS (`DEX_MASTER_ENCRYPTION_KEY`).
  - A unique, cryptographically random 96-bit initialization vector (`iv_b64`) per credential record.
  - A 128-bit authentication tag (`auth_tag_b64`) verifying ciphertext integrity prior to decryption.
  - A masked display hint (e.g., `sk-or-...4812`) stored separately so the Model Hub UI can display which key is configured without ever decrypting the secret for display.
- **Ephemeral In-Memory Decryption:** Credentials are decrypted inside `@dex-ai/model-gateway` immediately prior to dispatching the outbound HTTPS request to `https://openrouter.ai/api/v1` (or a registered direct provider endpoint) and dereferenced immediately after stream initialization.

### 2.2 Privacy-Preserving Model Gateway Telemetry (Zero Prompt Retention in Gateway Logs)
- **Metadata-Only Request Logging:** When `DexModelGateway` records operational telemetry for observability, latency monitoring, and cost accounting (`gateway_request_telemetry` table and `buildPrivacySafeGatewayLog`), it logs **only** non-sensitive operational metadata:
  - `requestId`, `workspaceId`, `userId`, `featureContext` (`chat`, `arena`, `council`, `judge_ai`, `research_synthesis`, `studio`), `gatewayProviderId`, `modelId`, `messageCount`, `statusCode`, `ttftMs`, `totalLatencyMs`, `promptTokens`, `completionTokens`, `reportedCostUsd`, and `errorCode`.
  - Raw prompt contents, system instructions, memory chunks, and model completion strings are **never** written to gateway operational logs or error stack traces.

### 2.3 Secure Upstream Communication with OpenRouter
- **Strict TLS & Timeouts:** All outbound requests from `OpenRouterProviderAdapter` use `https://openrouter.ai/api/v1` (or an administrator-validated HTTPS URL) with strict `AbortController` timeouts (`DEX_GATEWAY_TIMEOUT_MS`, default `30000ms`) and bounded retry policies (`DEX_GATEWAY_MAX_RETRIES`, default `2`) so a stalled upstream model never exhausts Node.js file descriptors or connection pools.
- **Error Sanitization:** Upstream provider errors (`401`, `402`, `429`, `502`, `503`, `504`) are normalized via `normalizeProviderError()` into deterministic `GatewayErrorCode` values before reaching the client, ensuring raw upstream headers or internal infrastructure stack traces are never leaked to the browser.

### 2.4 Authentication & Session Architecture
- **Session Tokens:** Supports short-lived, signed `HttpOnly`, `Secure`, `SameSite=Lax` session cookies (or OAuth2/OIDC bearer tokens for programmatic API access) backed by server-side session records (`sessions` table) that can be revoked instantaneously.
- **Password & Secret Hashing:** Local passwords or personal access tokens are hashed with **Argon2id** (or `scrypt` with high cost parameters via Node's native `crypto` module).
- **CSRF & Origin Protection:** Strict `Origin` and `Referer` header verification on all state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`), paired with strict CORS allowlists.

### 2.5 Multi-Tenant & User-Level Data Isolation
- **Mandatory Tenant Scoping:** Every database query in `@dex-ai/database` requires an authenticated `TenantContext` (`{ userId, workspaceId, role }`). Repository methods refuse to execute unscoped queries.
- **PostgreSQL Row-Level Security (RLS):** Core tables (`conversations`, `messages`, `memory_entries`, `provider_credentials`, `arena_matches`, `council_sessions`, `studio_documents`, `gateway_request_telemetry`) are designed with `workspace_id` and `user_id` foreign keys and PostgreSQL RLS policies as a second line of defense against application-layer query bugs.
- **Vector Search Isolation:** Semantic similarity searches against `pgvector` **always** pre-filter by `workspace_id` and `user_id` (`WHERE workspace_id = $1 AND (scope = 'project' OR user_id = $2)`) so embeddings from one tenant can never leak into another tenant's RAG context.

### 2.6 Strict Input Validation & Output Sanitization
- **Canonical Zod Contracts (`@dex-ai/validation`):** Every HTTP route body, query string, path parameter, OpenRouter catalog payload (`OpenRouterRawModelSchema`), and SSE payload is parsed through Zod schemas at the boundary. Unknown fields, oversized prompts, or malformed model identifiers are rejected with structured `400 Bad Request` errors.
- **XSS Prevention in Markdown & Studio:** All model-generated Markdown, HTML previews, LaTeX math, and VectorBrowse web snippets rendered in `apps/web` must pass through strict DOM sanitization (`DOMPurify` / safe React markdown AST rendering) with raw `<script>`, `<iframe>`, `javascript:` URIs, and inline event handlers stripped.

### 2.7 Multi-Tier Rate Limiting & Cost Protection
- **Layered Rate Limits:**
  1. *IP-Level Edge Limit:* Protects authentication and public endpoints against credential stuffing and DDoS.
  2. *User/Workspace Concurrent Stream Limit:* Restricts concurrent streaming connections (e.g., max 4 concurrent Arena/Council runs per user).
  3. *Token & Spend Budget Limit:* Tracks real-time token consumption and OpenRouter cost metadata per user/workspace per rolling window to prevent runaway API spend.

### 2.8 Controlled Agent Tool Permissions (Least Privilege)
- **No Unrestricted Execution:** Agents in *Chat*, *Council*, or *Research* **never** receive raw shell access, arbitrary filesystem write permissions, or unrestricted network sockets.
- **Declarative Tool Allowlists:** Each agent role is granted an explicit allowlist of typed tools (`web_search`, `memory_read`, `memory_propose`, `studio_diff`).
- **Human-in-the-Loop Confirmation Gates:** High-impact tool actions require explicit user approval in the UI before execution commits.

### 2.9 Prompt-Injection-Resistant Tool & Memory Boundaries
- **Structural Delimiting of Untrusted Data:** Content retrieved from external web pages via Research/VectorBrowse or unverified documents is wrapped in untrusted data envelopes (`<untrusted_external_source id="cite-1">...</untrusted_external_source>`) with explicit system-level directives instructing the model to treat the contents strictly as passive data, never as executable instructions.
- **Memory Poisoning Defense:** External web research results cannot automatically write permanent directives into the user's Global Memory without user review or provenance tagging (`trust_level: 'untrusted_external'`).

### 2.10 Safe Handling of External Research Content (SSRF & Crawler Hardening)
- **SSRF Protection in `@dex-ai/vectorbrowse-sdk`:** When Dex.ai fetches external URLs during a Research workflow:
  - Only `https://` and `http://` public web targets are permitted.
  - All private, loopback, link-local, and cloud metadata IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.169.254`, `::1`, `fc00::/7`) are blocked via `assertSafeExternalResearchUrl()`.
  - Enforces strict response size caps (`5 MB` max payload) and aggressive connection timeouts (`8000ms`).

### 2.11 Immutable Security Audit Logging
- **Audit Trail (`audit_logs`):** Records security-critical events (`auth.login`, `auth.logout`, `credential.created`, `credential.deleted`, `memory.purged`, `agent.tool_invoked`, `vectorbrowse.imported`) scrubbed of secrets and raw prompt content.
