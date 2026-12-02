import type { Conversation, ThemeMode } from '../types/chat.js';

const KEYS = {
  conversations: 'dex_ai_conversations_v1',
  activeId: 'dex_ai_active_conv_v1',
  modelId: 'dex_ai_selected_model_v1',
  theme: 'dex_ai_theme_v1',
  temperature: 'dex_ai_temperature_v1',
} as const;

export function loadLocalConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEYS.conversations);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(KEYS.conversations, JSON.stringify(conversations));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveConversationId(): string | null {
  try {
    return localStorage.getItem(KEYS.activeId);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  try {
    if (id) localStorage.setItem(KEYS.activeId, id);
    else localStorage.removeItem(KEYS.activeId);
  } catch {
    // Ignore
  }
}

export function loadSelectedModelId(fallback: string): string {
  try {
    return localStorage.getItem(KEYS.modelId) || fallback;
  } catch {
    return fallback;
  }
}

export function saveSelectedModelId(modelId: string): void {
  try {
    localStorage.setItem(KEYS.modelId, modelId);
  } catch {
    // Ignore
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const val = localStorage.getItem(KEYS.theme);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveThemeMode(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

export function loadTemperature(): number {
  try {
    const raw = localStorage.getItem(KEYS.temperature);
    if (!raw) return 0.7;
    const parsed = Number.parseFloat(raw);
    return Number.isNaN(parsed) ? 0.7 : Math.min(2, Math.max(0, parsed));
  } catch {
    return 0.7;
  }
}

export function saveTemperature(temp: number): void {
  try {
    localStorage.setItem(KEYS.temperature, String(temp));
  } catch {
    // Ignore
  }
}
