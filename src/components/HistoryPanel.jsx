import { useState } from 'react';
import { ArrowUpRight, Trash2, X } from 'lucide-react';
import { formatTimestamp } from '../utils/textHelpers.js';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'tts', label: 'Speech' },
  { id: 'stt', label: 'Transcripts' },
  { id: 'visual', label: 'Visuals' },
];

export default function HistoryPanel({ isOpen, onClose, items, onClearAll, onRestoreItem }) {
  const [filter, setFilter] = useState('all');

  if (!isOpen) {
    return null;
  }

  const visibleItems = filter === 'all' ? items : items.filter((item) => item.type === filter);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Session history">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l-[1.5px] border-[var(--line)] bg-[var(--sidebar-bg)] shadow-2xl">
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b-[1.5px] border-[var(--line)] px-6">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-[-0.02em] text-[var(--ink)]">
              Session History
            </h2>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.06em] text-[var(--ink-subtle)]">
              Stored for this browser session
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session history"
            className="studio-btn inline-flex h-8 w-8 items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-6 py-3">
          <div className="studio-toggle-group">
            {FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-active={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className="studio-toggle-btn cursor-pointer px-2.5 py-1 text-[0.64rem] whitespace-nowrap shrink-0"
              >
                {tab.label}
              </button>
            ))}
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="studio-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[0.64rem] text-rose-500 hover:border-rose-500/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Clear all
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {visibleItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-sm font-bold text-[var(--ink)]">
                No items yet
              </p>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                Generations from Text to Speech, Speech to Text, and Text to Visuals appear here during your session.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {visibleItems.map((item) => (
                <li key={item.id} className="py-4 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[0.64rem] uppercase tracking-[0.06em] text-[var(--ink-subtle)]">
                        <span>{item.typeLabel}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.sourceLabel}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatTimestamp(item.createdAt)}</span>
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm font-medium text-[var(--ink)]">
                        {item.title}
                      </p>
                      {item.previewText && (
                        <p className="mt-1 line-clamp-2 font-mono text-[0.68rem] text-[var(--ink-muted)]">
                          {item.previewText}
                        </p>
                      )}
                    </div>

                    {item.imageDataUrl && (
                      <img
                        src={item.imageDataUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 shrink-0 rounded-[2px] border border-[var(--line)] object-cover"
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onRestoreItem(item)}
                    className="mt-2.5 inline-flex cursor-pointer items-center gap-1 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[var(--accent-text)] hover:underline"
                  >
                    Open in workspace
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
