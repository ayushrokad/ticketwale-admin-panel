import React, { useEffect, useId } from 'react';
import { RotateCcw, X } from 'lucide-react';

export interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  onApply: () => void;
  onReset: () => void;
  title?: string;
  subtitle?: string;
  activeCount?: number;
  applyLabel?: string;
  resetLabel?: string;
  children: React.ReactNode;
}

export function FilterDrawer({
  open,
  onClose,
  onApply,
  onReset,
  title = 'Filters',
  subtitle = 'Adjust view criteria and apply to refresh records.',
  activeCount = 0,
  applyLabel = 'Apply Filters',
  resetLabel = 'Reset',
  children,
}: FilterDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div
      className="overlay-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        className="filter-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="filter-drawer-header">
          <div className="tw-flex-col tw-gap-1">
            <div className="tw-flex-row tw-gap-2">
              <h2 id={titleId} className="type-title">
                {title}
              </h2>
              {activeCount > 0 ? (
                <span className="filter-btn-count">{activeCount}</span>
              ) : null}
            </div>
            {subtitle ? (
              <p className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="tw-btn tw-btn-icon"
            onClick={onClose}
            aria-label="Close filters"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="filter-drawer-body">{children}</div>

        <div className="filter-drawer-footer">
          <button type="button" className="tw-btn tw-btn-tertiary" onClick={onReset}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>{resetLabel}</span>
          </button>
          <div className="tw-flex-row tw-gap-2">
            <button type="button" className="tw-btn tw-btn-tertiary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="tw-btn tw-btn-primary" onClick={onApply}>
              {applyLabel}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
