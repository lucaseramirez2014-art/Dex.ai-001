# DEX.AI | ENGINEERING STANDARDS & CONVENTIONS

**Document Status:** Approved Foundation v1.0.0  
**Scope:** TypeScript, Code Quality, Testing, Security Hygiene, and Git Workflow

---

## 1. Core Engineering Tenets

1. **Strict Type Safety Everywhere:** TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, and `exactOptionalPropertyTypes: true` are enforced across all apps and packages. `any` is prohibited; use `unknown` paired with Zod parsing at system boundaries.
2. **No Fake AI or Deceptive Placeholders:** Every module must clearly distinguish between real provider integration, deterministic architectural simulation/test harnesses, and unimplemented future milestones. Never hardcode fake static strings and claim they are live LLM completions.
3. **Zero Secret Tolerance:** Never commit API keys, database passwords, encryption keys, or customer PII. All secrets enter the runtime strictly via validated environment variables (`@dex-ai/config`).
4. **Explicit Package Boundaries:** Internal packages export their public contract exclusively via `src/index.ts`. Cross-package deep imports into internal files are forbidden.

---

## 2. TypeScript & Naming Conventions

- **Files & Directories:**
  - React Components: `PascalCase.tsx` (e.g., `CommandShell.tsx`, `ArenaSplitView.tsx`).
  - Non-component TypeScript modules: `kebab-case.ts` (e.g., `credential-vault.ts`, `stream-normalizer.ts`).
  - Test files: Colocated `*.test.ts` or `*.test.tsx` inside `src/__tests__/` or alongside the module.
- **Identifiers:**
  - Types, Interfaces, Zod Schema Types, React Components: `PascalCase`
  - Functions, variables, instances: `camelCase`
  - True compile-time constants & environment keys: `UPPER_SNAKE_CASE`
  - Database columns: `snake_case` (mapped cleanly at the `@dex-ai/database` repository boundary to `camelCase` domain objects).

---

## 3. Frontend Standards (`apps/web`, `packages/ui`, `packages/design-system`)

- **Design Token Fidelity:** Always reference semantic CSS variables (`var(--bg)`, `var(--sidebar)`, `var(--surface)`, `var(--elevated)`, `var(--border)`, `var(--accent)`, `var(--text)`, `var(--text-muted)`) defined in `@dex-ai/design-system` rather than scattered arbitrary hex values.
- **Keyboard Accessibility:** All command bars, model pickers, modals, and sidebar tabs must be operable via keyboard shortcuts (`Cmd/Ctrl + K`, `Escape`, arrow key navigation) with visible `2px solid var(--accent)` focus outlines.
- **State Management:** Keep state close to where it is used; separate server/stream state (active SSE runs, fetched models, memory items) from ephemeral UI state (active sidebar tab, density mode, modal visibility).

---

## 4. Backend & Domain Package Standards (`apps/api`, `apps/worker`, `packages/*`)

- **Fastify Route Structure:**
  - Every route declares its request/response schema using `@dex-ai/validation` Zod schemas.
  - Route handlers are thin controllers that extract the authenticated `TenantContext`, delegate business logic to domain services (`@dex-ai/model-gateway`, `@dex-ai/orchestrator`, `@dex-ai/memory`), and format the response envelope.
- **Cancellation & Resource Cleanup:**
  - Every streaming route connects the HTTP request `close`/`abort` lifecycle event to an `AbortController` passed down to `@dex-ai/model-gateway` and `@dex-ai/orchestrator`, ensuring upstream LLM generation stops immediately if the user disconnects.
- **Structured Logging:**
  - Use Fastify's structured JSON logger (Pino) with automatic redaction rules (`req.headers.authorization`, `req.headers.cookie`, `*.apiKey`, `*.secret`, `*.ciphertext`).

---

## 5. Testing Strategy (Vitest)

Every package in the monorepo must maintain deterministic automated tests executed via `Vitest`:

1. **Unit Tests (`packages/*/src/**/*.test.ts`):**
   - `@dex-ai/validation`: Schema acceptance and rejection of malformed inputs, prompt-injection payloads, and invalid URLs.
   - `@dex-ai/model-gateway`: AES-256-GCM credential encryption/decryption roundtrips, tamper detection, stream event normalization, and cost/latency calculations.
   - `@dex-ai/orchestrator`: Arena blind candidate aliasing, vote tallying, and Council DAG stage execution and budget enforcement.
   - `@dex-ai/memory`: Context window token budgeting, scope isolation filtering, and cosine similarity ranking.
   - `@dex-ai/vectorbrowse-sdk`: Parsing of VectorBrowse `default.json` plugins, `!bang` category expansion, slash command resolution, and SSRF private-IP blocking.
2. **Integration Tests (`apps/api/src/**/*.test.ts`):**
   - Fastify `inject()` tests verifying HTTP status codes, response envelopes, authentication guards, and SSE stream headers.
