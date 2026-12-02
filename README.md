# Dex.ai

**Dex.ai** is a production-oriented, multi-model AI SaaS platform unifying conversational AI, side-by-side model evaluations (**Arena**), collaborative multi-agent workflows (**Council**), deep web synthesis (**Research** powered by **VectorBrowse**), artifact creation (**Studio**), persistent user-controlled context (**Memory**), and multi-provider management (**Model Hub**).

Dex.ai is the full-stack sibling product to **VectorBrowse**, sharing its signature **Electric Orange (`#FF7A00`) & Technical Charcoal (`#0e0f12`)** design language and command-first interaction grammar.

---

## Repository Structure

```text
dex-ai/
├── apps/
│   ├── web/                  # React + TypeScript + Vite + Tailwind CSS application shell
│   ├── api/                  # Fastify HTTP & Server-Sent Events (SSE) API service
│   └── worker/               # Background job processor for Research crawls & Memory embeddings
├── packages/
│   ├── config/               # Environment validation & typed platform configuration
│   ├── design-system/        # Ecosystem design tokens audited from VectorBrowse v1.3.0
│   ├── validation/           # Canonical Zod schemas for API requests, SSE frames & domain entities
│   ├── database/             # PostgreSQL 16 + pgvector schema, RLS policies & repository contracts
│   ├── vectorbrowse-sdk/     # VectorBrowse plugin schema compatibility, !bang parser & SSRF guard
│   ├── model-gateway/        # Multi-provider adapter interface, AES-256-GCM vault & stream normalizer
│   ├── memory/               # Three-tier persistent memory engine & context window budgeter
│   ├── orchestrator/         # Concurrent Arena multiplexer & multi-stage Council DAG engine
│   └── ui/                   # Reusable React UI primitives sharing VectorBrowse visual DNA
├── infrastructure/           # Docker Compose (PostgreSQL 16 + pgvector, Redis) & SQL migrations
└── docs/                     # Core architectural, design, security & roadmap specifications
```

---

## Core Documentation

- [Product Vision & Ecosystem Strategy](docs/PRODUCT_VISION.md)
- [System Architecture & Boundaries](docs/ARCHITECTURE.md)
- [Ecosystem Design System & VectorBrowse Audit](docs/DESIGN_SYSTEM.md)
- [Security Architecture & Threat Model](docs/SECURITY.md)
- [Development Roadmap (Milestones 001–006)](docs/ROADMAP.md)
- [API & Multiplexed SSE Specification](docs/API_SPECIFICATION.md)
- [Engineering Standards & Conventions](docs/ENGINEERING_STANDARDS.md)
- [Architectural Decision Records (ADRs)](docs/ARCHITECTURAL_DECISIONS.md)

---

## Quick Start (Milestone 001 Foundation)

```bash
# 1. Install workspace dependencies
npm install

# 2. Run monorepo TypeScript build & verification
npm run typecheck

# 3. Execute unit & integration test suites across all packages
npm test

# 4. Start the API server and Web application shell
npm run dev:api
npm run dev:web
```
