import type {
  Conversation,
  HealthStatus,
  MessageMetrics,
  ModelOption,
} from '../types/chat.js';

export interface ModelsResponse {
  primaryGateway: string;
  defaultRoleModels: {
    chatModelId: string;
    judgeModelId: string;
    synthesisModelId: string;
  };
  models: ModelOption[];
}

export async function fetchHealthStatus(): Promise<HealthStatus | null> {
  try {
    const res = await fetch('/api/v1/health');
    if (!res.ok) return null;
    const json = (await res.json()) as {
      ok: boolean;
      data?: {
        status: string;
        subsystems?: {
          primaryModelProvider?: string;
          openRouterConfigured?: boolean;
        };
      };
    };
    if (!json.ok || !json.data) return null;
    return {
      status: json.data.status,
      primaryModelProvider: json.data.subsystems?.primaryModelProvider ?? 'openrouter',
      openRouterConfigured: Boolean(json.data.subsystems?.openRouterConfigured),
    };
  } catch {
    return null;
  }
}

export async function fetchModelsCatalog(): Promise<ModelsResponse | null> {
  try {
    const res = await fetch('/api/v1/models');
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; data?: ModelsResponse };
    return json.ok && json.data ? json.data : null;
  } catch {
    return null;
  }
}

export async function syncLiveModelsCatalog(): Promise<ModelOption[] | null> {
  try {
    const res = await fetch('/api/v1/models/sync', { method: 'POST' });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      ok: boolean;
      data?: { models: ModelOption[] };
    };
    return json.ok && json.data ? json.data.models : null;
  } catch {
    return null;
  }
}

export async function syncConversationToServer(conv: Conversation): Promise<void> {
  try {
    await fetch('/api/v1/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(conv),
    });
  } catch {
    // Non-fatal: localStorage remains authoritative offline
  }
}

export async function deleteConversationOnServer(id: string): Promise<void> {
  try {
    await fetch(`/api/v1/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch {
    // Non-fatal
  }
}

export interface StreamChatParams {
  modelId: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  temperature?: number;
  signal?: AbortSignal;
  onDelta: (channel: 'content' | 'reasoning', delta: string) => void;
  onMetrics: (metrics: MessageMetrics) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

/**
 * Streams real-time SSE events from Dex.ai's Fastify gateway (`POST /api/v1/gateway/stream`).
 * Provider credentials stay strictly on the backend server.
 */
export async function streamChatCompletion(params: StreamChatParams): Promise<void> {
  try {
    const response = await fetch('/api/v1/gateway/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modelId: params.modelId,
        featureContext: 'chat',
        messages: params.messages,
        temperature: params.temperature ?? 0.7,
      }),
      signal: params.signal,
    });

    if (!response.ok || !response.body) {
      const errJson = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      params.onError(
        errJson.error?.message || `Gateway request failed with HTTP ${response.status}`
      );
      params.onDone();
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payloadStr = line.slice(5).trim();
        if (!payloadStr) continue;

        try {
          const event = JSON.parse(payloadStr) as
            | { type: 'candidate.delta'; channel: 'content' | 'reasoning'; delta: string }
            | { type: 'candidate.metrics'; metrics: MessageMetrics }
            | { type: 'stream.error'; message: string }
            | { type: 'stream.done' };

          if (event.type === 'candidate.delta') {
            params.onDelta(event.channel, event.delta);
          } else if (event.type === 'candidate.metrics') {
            params.onMetrics(event.metrics);
          } else if (event.type === 'stream.error') {
            params.onError(event.message);
          }
        } catch {
          // Ignore malformed SSE frame
        }
      }
    }

    params.onDone();
  } catch (err) {
    if (params.signal?.aborted) {
      params.onDone();
      return;
    }
    params.onError(
      err instanceof Error ? err.message : 'Connection to Dex.ai API was interrupted.'
    );
    params.onDone();
  }
}
