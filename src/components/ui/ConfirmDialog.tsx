import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  auditNote?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  auditNote = 'This administrative action will be recorded in the platform audit trail.',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="overlay-backdrop centered"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="modal-panel surface-raised" style={{ width: 'min(460px, 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            {destructive && (
              <AlertTriangle size={18} strokeWidth={1.5} style={{ color: 'var(--status-danger-text)' }} aria-hidden="true" />
            )}
            <h2 id="confirm-dialog-title" className="type-title">{title}</h2>
          </div>
          <Button iconOnly variant="tertiary" aria-label="Close confirmation dialog" tooltip="Close" onClick={onCancel}>
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </Button>
        </div>

        <p className="type-body">{description}</p>

        {auditNote && (
          <div className="tw-recessed type-footnote">{auditNote}</div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
          <Button variant="tertiary" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={destructive ? 'destructive' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export const ConfirmationModal = ConfirmDialog;
