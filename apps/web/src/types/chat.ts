export type ThemeMode = 'dark' | 'light';

export interface MessageMetrics {
  ttftMs: number | null;
  totalLatencyMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  estimatedCostUsd: number | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  modelId?: string;
  createdAt: string;
  metrics?: MessageMetrics | null;
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  modelId: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ModelPricing {
  promptUsdPerToken: number | null;
  completionUsdPerToken: number | null;
  promptUsdPerMillion: number | null;
  completionUsdPerMillion: number | null;
}

export interface ModelOption {
  id: string;
  gatewayProviderId: string;
  upstreamProvider: string;
  displayName: string;
  description: string | null;
  contextWindowTokens: number | null;
  maxOutputTokens: number | null;
  inputModalities: string[];
  supportsToolCalling: boolean | null;
  availability: string;
  pricing: ModelPricing | null;
}

export interface HealthStatus {
  status: string;
  primaryModelProvider: string;
  openRouterConfigured: boolean;
}
