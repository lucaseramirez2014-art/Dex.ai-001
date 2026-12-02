import React, { useEffect, useRef, useState } from 'react';
import type { ModelOption } from '../types/chat.js';

interface ModelSelectorProps {
  models: ModelOption[];
  selectedModelId: string;
  isSyncing: boolean;
  onSelect: (modelId: string) => void;
  onSyncModels: () => void;
}

export function ModelSelector({
  models,
  selectedModelId,
  isSyncing,
  onSelect,
  onSyncModels,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedModel = models.find((m) => m.id === selectedModelId);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  const trimmed = query.trim().toLowerCase();
  const filtered = models.filter(
    (m) =>
      !trimmed ||
      m.displayName.toLowerCase().includes(trimmed) ||
      m.id.toLowerCase().includes(trimmed) ||
      m.upstreamProvider.toLowerCase().includes(trimmed)
  );

  return (
    <div className="dex-model-selector" ref={wrapRef}>
      <button
        type="button"
        className={`dex-model-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        title="Select OpenRouter AI Model"
      >
        <span className="dex-model-dot" />
        <span className="dex-model-trigger-name">
          {selectedModel ? selectedModel.displayName : selectedModelId}
        </span>
        <span className="dex-model-chevron">▾</span>
      </button>

      {open && (
        <div className="dex-model-popover" role="listbox" aria-label="Select AI Model">
          <div className="dex-model-popover-head">
            <input
              ref={inputRef}
              type="text"
              className="dex-model-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${models.length} OpenRouter models…`}
            />
            <button
              type="button"
              className="dex-sync-btn"
              onClick={onSyncModels}
              disabled={isSyncing}
              title="Sync live catalog from OpenRouter"
            >
              {isSyncing ? '…' : '↻'}
            </button>
          </div>

          <div className="dex-model-list">
            {filtered.length === 0 ? (
              <div className="dex-model-empty">No models match “{query}”.</div>
            ) : (
              filtered.slice(0, 60).map((m) => {
                const isSelected = m.id === selectedModelId;
                const ctxK = m.contextWindowTokens
                  ? `${Math.round(m.contextWindowTokens / 1000)}k`
                  : null;
                const priceLabel =
                  m.pricing?.promptUsdPerMillion != null &&
                  m.pricing?.completionUsdPerMillion != null
                    ? `$${m.pricing.promptUsdPerMillion}/$${m.pricing.completionUsdPerMillion}`
                    : null;

                return (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`dex-model-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      onSelect(m.id);
                      setOpen(false);
                    }}
                  >
                    <div className="dex-model-option-top">
                      <span className="dex-model-option-name">{m.displayName}</span>
                      {isSelected && <span className="dex-model-check">✓</span>}
                    </div>
                    <div className="dex-model-option-meta">
                      <code>{m.id}</code>
                      {ctxK && <span>· {ctxK} ctx</span>}
                      {priceLabel && <span>· {priceLabel}/1M</span>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
