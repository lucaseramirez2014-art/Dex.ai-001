import React from 'react';
import { DexBadge } from '@dex-ai/ui';
import type { HealthStatus, ModelOption } from '../types/chat.js';

interface SettingsModalProps {
  open: boolean;
  health: HealthStatus | null;
  models: ModelOption[];
  temperature: number;
  isSyncing: boolean;
  onChangeTemperature: (val: number) => void;
  onSyncModels: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  health,
  models,
  temperature,
  isSyncing,
  onChangeTemperature,
  onSyncModels,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div className="dex-modal-backdrop" onClick={onClose}>
      <div className="dex-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="dex-modal-head">
          <div>
            <h2 className="dex-modal-title">Model Hub & Gateway Settings</h2>
            <p className="dex-modal-sub">
              Server-side OpenRouter credentials managed securely via <code>.env</code> &amp; AES-256-GCM vault.
            </p>
          </div>
          <button type="button" className="dex-icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="dex-modal-section">
          <div className="dex-setting-row">
            <div>
              <div className="dex-setting-label">Primary Model Gateway</div>
              <div className="dex-setting-hint">
                API keys are never exposed in browser code.
              </div>
            </div>
            <DexBadge variant={health?.openRouterConfigured ? 'active' : 'disabled'}>
              {health?.openRouterConfigured
                ? `${health.primaryModelProvider.toUpperCase()} · Connected`
                : 'API Offline / Key Missing'}
            </DexBadge>
          </div>

          <div className="dex-setting-row">
            <div>
              <div className="dex-setting-label">Synced OpenRouter Catalog</div>
              <div className="dex-setting-hint">
                {models.length} models currently available in Model Selector.
              </div>
            </div>
            <button
              type="button"
              className="dex-btn-secondary"
              onClick={onSyncModels}
              disabled={isSyncing}
            >
              {isSyncing ? 'Syncing…' : '↻ Sync Live Models'}
            </button>
          </div>

          <div className="dex-setting-row">
            <div>
              <div className="dex-setting-label">Sampling Temperature ({temperature.toFixed(1)})</div>
              <div className="dex-setting-hint">
                Lower values produce more deterministic answers; higher values increase creativity.
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={temperature}
              onChange={(e) => onChangeTemperature(Number.parseFloat(e.target.value))}
              style={{ accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
        </div>

        <div className="dex-modal-footer">
          <button type="button" className="dex-btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
