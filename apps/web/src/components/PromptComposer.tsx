import React, { useEffect, useRef } from 'react';

interface PromptComposerProps {
  value: string;
  isStreaming: boolean;
  modelName: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  onStop: () => void;
}

export function PromptComposer({
  value,
  isStreaming,
  modelName,
  onChange,
  onSubmit,
  onStop,
}: PromptComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) {
        onSubmit();
      }
    }
  };

  return (
    <div className="dex-composer-outer">
      <div className="dex-composer-box">
        <textarea
          ref={textareaRef}
          rows={1}
          className="dex-composer-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Message ${modelName}…`}
          aria-label="Prompt message"
        />
        {isStreaming ? (
          <button
            type="button"
            className="dex-send-btn stop"
            onClick={onStop}
            title="Stop generating"
            aria-label="Stop generating"
          >
            ■
          </button>
        ) : (
          <button
            type="button"
            className="dex-send-btn"
            onClick={onSubmit}
            disabled={!value.trim()}
            title="Send message (Enter)"
            aria-label="Send message"
          >
            ↑
          </button>
        )}
      </div>
      <div className="dex-composer-hint">
        <span>Enter to send · Shift+Enter for new line</span>
        <span>Powered by Dex Model Gateway (OpenRouter)</span>
      </div>
    </div>
  );
}
