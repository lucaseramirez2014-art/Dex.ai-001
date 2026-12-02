import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteConversationOnServer,
  fetchHealthStatus,
  fetchModelsCatalog,
  streamChatCompletion,
  syncConversationToServer,
  syncLiveModelsCatalog,
} from './lib/api.js';
import {
  loadActiveConversationId,
  loadLocalConversations,
  loadSelectedModelId,
  loadTemperature,
  loadThemeMode,
  saveActiveConversationId,
  saveLocalConversations,
  saveSelectedModelId,
  saveTemperature,
  saveThemeMode,
} from './lib/storage.js';
import type {
  ChatMessage,
  Conversation,
  HealthStatus,
  MessageMetrics,
  ModelOption,
  ThemeMode,
} from './types/chat.js';
import { Sidebar } from './components/Sidebar.js';
import { ModelSelector } from './components/ModelSelector.js';
import { ChatViewport } from './components/ChatViewport.js';
import { PromptComposer } from './components/PromptComposer.js';
import { SettingsModal } from './components/SettingsModal.js';

const FALLBACK_MODEL_OPTIONS: ModelOption[] = [
  {
    id: 'anthropic/claude-sonnet-5.5',
    gatewayProviderId: 'openrouter',
    upstreamProvider: 'anthropic',
    displayName: 'Anthropic: Claude Sonnet 5.5',
    description: null,
    contextWindowTokens: 1_000_000,
    maxOutputTokens: null,
    inputModalities: ['text', 'image'],
    supportsToolCalling: true,
    availability: 'available',
    pricing: null,
  },
  {
    id: 'openai/gpt-6.2-sol',
    gatewayProviderId: 'openrouter',
    upstreamProvider: 'openai',
    displayName: 'OpenAI: GPT-6.2 Sol',
    description: null,
    contextWindowTokens: 1_050_000,
    maxOutputTokens: null,
    inputModalities: ['text', 'image'],
    supportsToolCalling: true,
    availability: 'available',
    pricing: null,
  },
  {
    id: 'google/gemini-4-neon',
    gatewayProviderId: 'openrouter',
    upstreamProvider: 'google',
    displayName: 'Google: Gemini 4 Neon',
    description: null,
    contextWindowTokens: 1_048_576,
    maxOutputTokens: null,
    inputModalities: ['text', 'image'],
    supportsToolCalling: true,
    availability: 'available',
    pricing: null,
  },
  {
    id: 'x-ai/grok-4.7',
    gatewayProviderId: 'openrouter',
    upstreamProvider: 'x-ai',
    displayName: 'xAI: Grok 4.7',
    description: null,
    contextWindowTokens: 500_000,
    maxOutputTokens: null,
    inputModalities: ['text', 'image'],
    supportsToolCalling: true,
    availability: 'available',
    pricing: null,
  },
  {
    id: 'deepseek/deepseek-v4.1-flash',
    gatewayProviderId: 'openrouter',
    upstreamProvider: 'deepseek',
    displayName: 'DeepSeek: DeepSeek V4.1 Flash',
    description: null,
    contextWindowTokens: 1_048_576,
    maxOutputTokens: null,
    inputModalities: ['text'],
    supportsToolCalling: true,
    availability: 'available',
    pricing: null,
  },
  {
    id: 'openrouter/auto',
    gatewayProviderId: 'openrouter',
    upstreamProvider: 'openrouter',
    displayName: 'OpenRouter: Auto Router (Best Available)',
    description: null,
    contextWindowTokens: null,
    maxOutputTokens: null,
    inputModalities: ['text', 'image'],
    supportsToolCalling: true,
    availability: 'available',
    pricing: null,
  },
];

function generateTitleFromPrompt(prompt: string): string {
  const clean = prompt.replace(/\s+/g, ' ').trim();
  if (clean.length <= 42) return clean;
  return `${clean.slice(0, 42).trim()}…`;
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadLocalConversations()
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() =>
    loadActiveConversationId()
  );

  const [models, setModels] = useState<ModelOption[]>(FALLBACK_MODEL_OPTIONS);
  const [selectedModelId, setSelectedModelId] = useState<string>(() =>
    loadSelectedModelId('anthropic/claude-sonnet-5.5')
  );
  const [temperature, setTemperature] = useState<number>(() => loadTemperature());
  const [isSyncingModels, setIsSyncingModels] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const [composerValue, setComposerValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastMetrics, setLastMetrics] = useState<MessageMetrics | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemeMode(theme);
  }, [theme]);

  // Persist conversations & active ID to localStorage
  useEffect(() => {
    saveLocalConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveActiveConversationId(activeConversationId);
  }, [activeConversationId]);

  useEffect(() => {
    saveSelectedModelId(selectedModelId);
  }, [selectedModelId]);

  useEffect(() => {
    saveTemperature(temperature);
  }, [temperature]);

  const handleSyncModels = useCallback(async () => {
    setIsSyncingModels(true);
    const live = await syncLiveModelsCatalog();
    if (live && live.length > 0) {
      setModels(live);
    }
    setIsSyncingModels(false);
  }, []);

  // Bootstrap health check & OpenRouter models on mount
  useEffect(() => {
    fetchHealthStatus().then((h) => {
      if (h) setHealth(h);
    });
    fetchModelsCatalog().then((res) => {
      if (res?.models && res.models.length > 0) {
        setModels(res.models);
      }
      // Trigger live OpenRouter catalog sync in background for full pricing & context metadata
      handleSyncModels();
    });
  }, [handleSyncModels]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  const selectedModelMeta = models.find((m) => m.id === selectedModelId);
  const selectedModelName = selectedModelMeta?.displayName ?? selectedModelId;

  const handleNewChat = useCallback(() => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    setActiveConversationId(null);
    setLastMetrics(null);
    setComposerValue('');
  }, [isStreaming]);

  // Global keyboard shortcut: Cmd/Ctrl + K -> New Chat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNewChat]);

  const handleRenameConversation = (id: string, newTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const updated = { ...c, title: newTitle, updatedAt: new Date().toISOString() };
        syncConversationToServer(updated);
        return updated;
      })
    );
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) {
      setActiveConversationId(null);
    }
    deleteConversationOnServer(id);
  };

  const dispatchPrompt = useCallback(
    async (promptText: string, targetConvId: string | null, existingMessages: ChatMessage[]) => {
      const trimmed = promptText.trim();
      if (!trimmed || isStreaming) return;

      const now = new Date().toISOString();
      const convId = targetConvId ?? `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const userMessage: ChatMessage = {
        id: `msg_u_${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: now,
      };

      const assistantMessageId = `msg_a_${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        reasoning: '',
        modelId: selectedModelId,
        createdAt: now,
        metrics: null,
      };

      const nextMessages = [...existingMessages, userMessage, assistantPlaceholder];

      if (!targetConvId) {
        const newConv: Conversation = {
          id: convId,
          title: generateTitleFromPrompt(trimmed),
          modelId: selectedModelId,
          messages: nextMessages,
          createdAt: now,
          updatedAt: now,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(convId);
      } else {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  modelId: selectedModelId,
                  messages: nextMessages,
                  updatedAt: now,
                }
              : c
          )
        );
      }

      setComposerValue('');
      setIsStreaming(true);
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const apiMessages = [
        {
          role: 'system' as const,
          content:
            'You are Dex.ai, a helpful, technically rigorous multi-model AI assistant. Use clear Markdown formatting when appropriate.',
        },
        ...[...existingMessages, userMessage].map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ];

      await streamChatCompletion({
        modelId: selectedModelId,
        messages: apiMessages,
        temperature,
        signal: controller.signal,
        onDelta: (channel, delta) => {
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== convId) return c;
              return {
                ...c,
                messages: c.messages.map((m) => {
                  if (m.id !== assistantMessageId) return m;
                  if (channel === 'reasoning') {
                    return { ...m, reasoning: (m.reasoning ?? '') + delta };
                  }
                  return { ...m, content: m.content + delta };
                }),
              };
            })
          );
        },
        onMetrics: (metrics) => {
          setLastMetrics(metrics);
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== convId) return c;
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, metrics } : m
                ),
              };
            })
          );
        },
        onError: (errMessage) => {
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== convId) return c;
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId
                    ? {
                        ...m,
                        content: m.content
                          ? `${m.content}\n\n> **Gateway Error:** ${errMessage}`
                          : `**Gateway Error:** ${errMessage}`,
                        isError: true,
                      }
                    : m
                ),
              };
            })
          );
        },
        onDone: () => {
          setIsStreaming(false);
          abortControllerRef.current = null;
          setConversations((prev) => {
            const finalConv = prev.find((c) => c.id === convId);
            if (finalConv) {
              syncConversationToServer(finalConv);
            }
            return prev;
          });
        },
      });
    },
    [isStreaming, selectedModelId, temperature]
  );

  const handleSubmit = () => {
    dispatchPrompt(
      composerValue,
      activeConversation?.id ?? null,
      activeConversation?.messages ?? []
    );
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  };

  const handleRegenerate = () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    // Find last user message
    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i]?.role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;
    const lastUserMsg = msgs[lastUserIdx]!;
    const priorMessages = msgs.slice(0, lastUserIdx);
    dispatchPrompt(lastUserMsg.content, activeConversation.id, priorMessages);
  };

  return (
    <div className="dex-app-shell">
      <div className="dex-ambient">
        <div className="dex-orb one" />
        <div className="dex-orb two" />
      </div>

      <Sidebar
        collapsed={sidebarCollapsed}
        conversations={conversations}
        activeConversationId={activeConversationId}
        theme={theme}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => {
          if (isStreaming) handleStopStreaming();
          setActiveConversationId(id);
          const conv = conversations.find((c) => c.id === id);
          if (conv?.modelId) setSelectedModelId(conv.modelId);
        }}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="dex-main">
        <header className="dex-topbar">
          <div className="dex-topbar-left">
            {sidebarCollapsed && (
              <button
                type="button"
                className="dex-icon-btn"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand Sidebar"
                aria-label="Expand Sidebar"
              >
                ◧
              </button>
            )}
            <ModelSelector
              models={models}
              selectedModelId={selectedModelId}
              isSyncing={isSyncingModels}
              onSelect={setSelectedModelId}
              onSyncModels={handleSyncModels}
            />
          </div>

          <div className="dex-topbar-center">
            {activeConversation ? activeConversation.title : 'New Conversation'}
          </div>

          <div className="dex-topbar-right">
            {lastMetrics && (
              <div className="dex-telemetry-chip" title="Latest generation telemetry">
                {lastMetrics.ttftMs != null && <span>{lastMetrics.ttftMs}ms</span>}
                {lastMetrics.completionTokens != null && (
                  <span>· {lastMetrics.completionTokens} tok</span>
                )}
              </div>
            )}
            <button
              type="button"
              className="dex-icon-btn"
              onClick={() => setSettingsOpen(true)}
              title="Model Hub & Gateway Settings"
              aria-label="Settings"
            >
              ⚙
            </button>
          </div>
        </header>

        <ChatViewport
          messages={activeConversation?.messages ?? []}
          isStreaming={isStreaming}
          selectedModelName={selectedModelName}
          onStarterPrompt={(prompt) => dispatchPrompt(prompt, null, [])}
          onRegenerate={handleRegenerate}
        />

        <PromptComposer
          value={composerValue}
          isStreaming={isStreaming}
          modelName={selectedModelName}
          onChange={setComposerValue}
          onSubmit={handleSubmit}
          onStop={handleStopStreaming}
        />
      </main>

      <SettingsModal
        open={settingsOpen}
        health={health}
        models={models}
        temperature={temperature}
        isSyncing={isSyncingModels}
        onChangeTemperature={setTemperature}
        onSyncModels={handleSyncModels}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
