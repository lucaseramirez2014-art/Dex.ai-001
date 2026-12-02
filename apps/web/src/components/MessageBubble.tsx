import React, { useState } from 'react';
import { DexBrandMark } from '@dex-ai/ui';
import type { ChatMessage } from '../types/chat.js';
import { MarkdownRenderer } from './MarkdownRenderer.js';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreamingThis: boolean;
  isLastAssistant: boolean;
  onRegenerate?: () => void;
}

export function MessageBubble({
  message,
  isStreamingThis,
  isLastAssistant,
  onRegenerate,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [reasoningOpen, setReasoningOpen] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (message.role === 'user') {
    return (
      <div className="dex-msg-row user">
        <div className="dex-user-bubble">
          <div className="dex-user-text">{message.content}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`dex-msg-row assistant ${message.isError ? 'error' : ''}`}>
      <div className="dex-assistant-avatar">
        <DexBrandMark letter="D" size="sm" />
      </div>
      <div className="dex-assistant-body">
        <div className="dex-assistant-meta">
          <span className="dex-assistant-label">Dex.ai</span>
          {message.modelId && <code className="dex-assistant-model">{message.modelId}</code>}
          {message.metrics?.ttftMs != null && (
            <span className="dex-assistant-stat">{message.metrics.ttftMs}ms TTFT</span>
          )}
          {message.metrics?.completionTokens != null && (
            <span className="dex-assistant-stat">{message.metrics.completionTokens} tok</span>
          )}
        </div>

        {message.reasoning && message.reasoning.trim().length > 0 && (
          <div className="dex-reasoning-wrap">
            <button
              type="button"
              className="dex-reasoning-toggle"
              onClick={() => setReasoningOpen((prev) => !prev)}
            >
              <span>{reasoningOpen ? '▾' : '▸'} Reasoning</span>
              <span className="dex-reasoning-chars">
                {message.reasoning.length} chars
              </span>
            </button>
            {reasoningOpen && (
              <div className="dex-reasoning-content">{message.reasoning}</div>
            )}
          </div>
        )}

        <div className="dex-assistant-content">
          {message.content ? (
            <MarkdownRenderer content={message.content} />
          ) : isStreamingThis ? (
            <div className="dex-typing-dots" aria-label="Generating response">
              <span />
              <span />
              <span />
            </div>
          ) : null}
        </div>

        {!isStreamingThis && message.content && (
          <div className="dex-msg-actions">
            <button type="button" className="dex-msg-action-btn" onClick={handleCopy}>
              {copied ? '✓ Copied' : 'Copy'}
            </button>
            {isLastAssistant && onRegenerate && (
              <button type="button" className="dex-msg-action-btn" onClick={onRegenerate}>
                ↻ Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
