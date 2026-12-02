import React, { useEffect, useRef } from 'react';
import { DexBrandMark } from '@dex-ai/ui';
import type { ChatMessage } from '../types/chat.js';
import { MessageBubble } from './MessageBubble.js';

interface ChatViewportProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  selectedModelName: string;
  onStarterPrompt: (prompt: string) => void;
  onRegenerate: () => void;
}

const STARTER_PROMPTS = [
  {
    title: 'System Architecture',
    prompt: 'Design a scalable rate-limiter in TypeScript using a sliding window algorithm and explain the trade-offs.',
  },
  {
    title: 'Debug & Refactor',
    prompt: 'Show me how to write a clean, cancellation-safe SSE streaming client in React with AbortController.',
  },
  {
    title: 'Technical Strategy',
    prompt: 'Compare PostgreSQL with pgvector versus a dedicated vector database for a multi-tenant AI SaaS.',
  },
  {
    title: 'Quick Explanation',
    prompt: 'Explain how AES-256-GCM authenticated encryption works in plain English with a concise code example.',
  },
];

export function ChatViewport({
  messages,
  isStreaming,
  selectedModelName,
  onStarterPrompt,
  onRegenerate,
}: ChatViewportProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, isStreaming]);

  if (messages.length === 0) {
    return (
      <div className="dex-viewport dex-welcome-viewport">
        <div className="dex-welcome-inner">
          <div className="dex-welcome-logo">
            <DexBrandMark letter="D" size="lg" />
          </div>
          <h1 className="dex-welcome-title">What can Dex.ai help you build?</h1>
          <p className="dex-welcome-sub">
            Connected to <strong>{selectedModelName}</strong> via the Dex OpenRouter Model Gateway.
          </p>

          <div className="dex-starter-grid">
            {STARTER_PROMPTS.map((card) => (
              <button
                key={card.title}
                type="button"
                className="dex-starter-card"
                onClick={() => onStarterPrompt(card.prompt)}
              >
                <div className="dex-starter-card-title">{card.title}</div>
                <div className="dex-starter-card-desc">{card.prompt}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Find index of the last assistant message for Regenerate button
  let lastAssistantIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]?.role === 'assistant') {
      lastAssistantIdx = i;
      break;
    }
  }

  return (
    <div className="dex-viewport">
      <div className="dex-messages-column">
        {messages.map((msg, idx) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isStreamingThis={isStreaming && idx === messages.length - 1 && msg.role === 'assistant'}
            isLastAssistant={idx === lastAssistantIdx}
            onRegenerate={idx === lastAssistantIdx ? onRegenerate : undefined}
          />
        ))}
        <div ref={endRef} style={{ height: '16px' }} />
      </div>
    </div>
  );
}
