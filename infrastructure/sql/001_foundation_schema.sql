-- ============================================================================
-- DEX.AI | MILESTONE 001 FOUNDATION DATABASE SCHEMA
-- Engine: PostgreSQL 16+ with pgvector
-- Security: Multi-tenant workspace & user isolation + AES-256-GCM credential vault
-- Primary Model Gateway: OpenRouter (with extensible direct/local/hosted adapters)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Identity & Workspace Tenancy
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT,
  theme_preference TEXT NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('dark', 'light')),
  density_preference TEXT NOT NULL DEFAULT 'comfortable' CHECK (density_preference IN ('comfortable', 'compact')),
  accent_color TEXT NOT NULL DEFAULT '#FF7A00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (workspace_id, user_id)
);

-- 2. Encrypted Provider Credential Vault (AES-256-GCM)
CREATE TABLE IF NOT EXISTS provider_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id TEXT NOT NULL CHECK (provider_id IN ('openrouter', 'openai', 'anthropic', 'google', 'xai', 'local', 'dex_hosted', 'custom')),
  label TEXT NOT NULL,
  masked_hint TEXT NOT NULL,
  ciphertext_b64 TEXT NOT NULL,
  iv_b64 TEXT NOT NULL,
  auth_tag_b64 TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_provider_credentials_workspace ON provider_credentials(workspace_id, provider_id);

-- 3. Centralized Model Hub Catalog Cache (Synced from OpenRouter & Direct Adapters)
CREATE TABLE IF NOT EXISTS models_catalog (
  id TEXT PRIMARY KEY, -- e.g. 'anthropic/claude-3.7-sonnet'
  gateway_provider_id TEXT NOT NULL DEFAULT 'openrouter' CHECK (gateway_provider_id IN ('openrouter', 'openai', 'anthropic', 'google', 'xai', 'local', 'dex_hosted', 'custom')),
  upstream_provider TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  context_window_tokens INTEGER,
  max_output_tokens INTEGER,
  input_modalities TEXT[] NOT NULL DEFAULT '{text}',
  output_modalities TEXT[] NOT NULL DEFAULT '{text}',
  supports_tool_calling BOOLEAN,
  supports_streaming BOOLEAN NOT NULL DEFAULT TRUE,
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'degraded', 'unavailable', 'requires_byok', 'unverified')),
  pricing_json JSONB, -- Nullable; stores exact provider pricing without fabrication
  capabilities TEXT[] NOT NULL DEFAULT '{}',
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Projects & Conversational AI Core
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  system_instructions TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  active_model_id TEXT NOT NULL,
  parent_conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
  forked_from_message_id UUID,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_workspace_user ON conversations(workspace_id, user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('system', 'user', 'assistant', 'tool')),
  model_id TEXT,
  provider_id TEXT,
  content TEXT NOT NULL,
  reasoning_content TEXT,
  ttft_ms INTEGER,
  total_latency_ms INTEGER,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  estimated_cost_usd NUMERIC(12, 6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at ASC);

-- 5. Arena (Side-by-Side Comparisons, Blind Voting & Judge AI)
CREATE TABLE IF NOT EXISTS arena_matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  blind_mode BOOLEAN NOT NULL DEFAULT TRUE,
  judge_model_id TEXT,
  judge_rationale TEXT,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'voted', 'failed')),
  winner_candidate_id TEXT,
  vote_verdict TEXT CHECK (vote_verdict IN ('candidate_a', 'candidate_b', 'tie', 'both_bad')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  voted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS arena_candidates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES arena_matches(id) ON DELETE CASCADE,
  slot_alias TEXT NOT NULL, -- e.g. 'candidate_a', 'candidate_b'
  model_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  response_content TEXT NOT NULL DEFAULT '',
  ttft_ms INTEGER,
  total_latency_ms INTEGER,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  estimated_cost_usd NUMERIC(12, 6),
  UNIQUE (match_id, slot_alias)
);

-- 6. Council (Collaborative Multi-Agent Deliberations)
CREATE TABLE IF NOT EXISTS council_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  objective TEXT NOT NULL,
  topology TEXT NOT NULL DEFAULT 'debate_critique_synthesis',
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed', 'budget_exceeded')),
  final_synthesis TEXT,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  max_budget_tokens INTEGER NOT NULL DEFAULT 32000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 7. Memory Engine (Structured Context & pgvector Embeddings)
CREATE TABLE IF NOT EXISTS memory_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('global', 'project', 'conversation')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  trust_level TEXT NOT NULL DEFAULT 'user_verified' CHECK (trust_level IN ('user_verified', 'agent_proposed', 'untrusted_external')),
  token_count INTEGER NOT NULL DEFAULT 0,
  embedding vector(1536),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_memory_entries_scope ON memory_entries(workspace_id, user_id, scope);
CREATE INDEX IF NOT EXISTS idx_memory_entries_vector ON memory_entries USING hnsw (embedding vector_cosine_ops);

-- 8. Research (VectorBrowse Integration & Verified Citations)
CREATE TABLE IF NOT EXISTS research_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  bang_category TEXT,
  synthesis_model_id TEXT,
  report_markdown TEXT,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS research_citations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  research_run_id UUID NOT NULL REFERENCES research_runs(id) ON DELETE CASCADE,
  citation_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  snippet TEXT NOT NULL,
  vectorbrowse_plugin_id TEXT,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Studio (Artifacts & Versioned Revisions)
CREATE TABLE IF NOT EXISTS studio_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('code', 'markdown', 'specification', 'json_schema')),
  language TEXT NOT NULL DEFAULT 'typescript',
  current_version INTEGER NOT NULL DEFAULT 1,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Privacy-Preserving Gateway Telemetry & Immutable Security Audit Log
-- Note: Gateway request logs NEVER store raw user prompts or completions.
CREATE TABLE IF NOT EXISTS gateway_request_telemetry (
  request_id TEXT PRIMARY KEY,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  feature_context TEXT NOT NULL CHECK (feature_context IN ('chat', 'arena', 'council', 'judge_ai', 'research_synthesis', 'studio')),
  gateway_provider_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  ttft_ms INTEGER,
  total_latency_ms INTEGER NOT NULL,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  reported_cost_usd NUMERIC(12, 6),
  retry_attempt INTEGER NOT NULL DEFAULT 0,
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gateway_telemetry_workspace ON gateway_request_telemetry(workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_workspace_time ON audit_logs(workspace_id, created_at DESC);
