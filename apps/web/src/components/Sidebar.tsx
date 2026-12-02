import React, { useState } from 'react';
import { DexBrandMark } from '@dex-ai/ui';
import type { Conversation, ThemeMode } from '../types/chat.js';

interface SidebarProps {
  collapsed: boolean;
  conversations: Conversation[];
  activeConversationId: string | null;
  theme: ThemeMode;
  onToggleCollapse: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onDeleteConversation: (id: string) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

const FUTURE_MODULES = [
  { id: 'arena', label: 'Arena', tag: 'Soon' },
  { id: 'council', label: 'Council', tag: 'Soon' },
  { id: 'research', label: 'Research', tag: 'Soon' },
  { id: 'studio', label: 'Studio', tag: 'Soon' },
  { id: 'memory', label: 'Memory', tag: 'Soon' },
];

export function Sidebar({
  collapsed,
  conversations,
  activeConversationId,
  theme,
  onToggleCollapse,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onToggleTheme,
  onOpenSettings,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditValue(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <aside className={`dex-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Conversations">
      <div className="dex-sidebar-header">
        <div className="dex-brand-row">
          <DexBrandMark letter="D" size="md" />
          <div className="dex-brand-copy">
            <span className="dex-brand-name">Dex.ai</span>
            <span className="dex-brand-sub">OpenRouter Gateway</span>
          </div>
        </div>
        <button
          type="button"
          className="dex-icon-btn"
          onClick={onToggleCollapse}
          title="Collapse Sidebar"
          aria-label="Collapse Sidebar"
        >
          ◧
        </button>
      </div>

      <div className="dex-sidebar-new-wrap">
        <button type="button" className="dex-new-chat-btn" onClick={onNewChat}>
          <span>＋ New Chat</span>
          <kbd className="dex-kbd">⌘K</kbd>
        </button>
      </div>

      <div className="dex-sidebar-section-label">Conversations</div>

      <div className="dex-thread-list">
        {conversations.length === 0 ? (
          <div className="dex-thread-empty">
            No conversations yet. Start a new chat to begin.
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isEditing = editingId === conv.id;

            return (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                className={`dex-thread-item ${isActive ? 'active' : ''}`}
                onClick={() => !isEditing && onSelectConversation(conv.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isEditing) onSelectConversation(conv.id);
                }}
              >
                {isEditing ? (
                  <input
                    type="text"
                    className="dex-thread-rename-input"
                    value={editValue}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => commitRename(conv.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(conv.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                ) : (
                  <>
                    <span className="dex-thread-title" title={conv.title}>
                      {conv.title}
                    </span>
                    <div className="dex-thread-actions">
                      <button
                        type="button"
                        className="dex-thread-action-btn"
                        title="Rename chat"
                        onClick={(e) => startRename(conv, e)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="dex-thread-action-btn danger"
                        title="Delete chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Extensible Platform Modules Slot (Ready for Arena, Council, Research, Studio, Memory) */}
      <div className="dex-ext-slot">
        <div className="dex-sidebar-section-label" style={{ padding: '0 0 6px 2px' }}>
          Workspace Modules
        </div>
        <div className="dex-ext-pills">
          {FUTURE_MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              className="dex-ext-pill"
              onClick={onOpenSettings}
              title={`${mod.label} — ready to extend in Dex.ai`}
            >
              <span>{mod.label}</span>
              <span className="dex-ext-pill-tag">{mod.tag}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="dex-sidebar-footer">
        <button type="button" className="dex-footer-btn" onClick={onToggleTheme}>
          <span>{theme === 'dark' ? '☀ Light Mode' : '☾ Dark Mode'}</span>
        </button>
        <button type="button" className="dex-footer-btn" onClick={onOpenSettings}>
          <span>⚙ Model Hub & Settings</span>
        </button>
      </div>
    </aside>
  );
}
