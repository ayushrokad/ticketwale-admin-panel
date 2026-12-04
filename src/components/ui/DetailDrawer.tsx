import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

interface DetailDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function DetailDrawer({ open, title, subtitle, onClose, footer, children }: DetailDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-panel surface-raised">
        <div className="drawer-panel-header">
          <div style={{ minWidth: 0 }}>
            <h2 id={titleId} className="type-title">{title}</h2>
            {subtitle && <p className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>{subtitle}</p>}
          </div>
          <Button iconOnly variant="tertiary" aria-label="Close drawer" tooltip="Close" onClick={onClose}>
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </Button>
        </div>

        <div className="drawer-panel-body">{children}</div>

        {footer ? <div className="drawer-panel-footer">{footer}</div> : null}
      </aside>
    </div>
  );
}
