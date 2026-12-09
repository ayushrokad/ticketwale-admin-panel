import { AlertDialog } from '@base-ui/react/alert-dialog';
import { AlertTriangle, X } from 'lucide-react';
import { MotionModalContent } from '../motion';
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
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="overlay-backdrop" />
        <AlertDialog.Popup
          className="modal-panel surface-raised"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 61,
            width: 'min(460px, calc(100vw - 32px))',
          }}
        >
          <MotionModalContent style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              {destructive && (
                <AlertTriangle size={18} strokeWidth={1.5} style={{ color: 'var(--status-danger-text)' }} aria-hidden="true" />
              )}
              <AlertDialog.Title className="type-title">{title}</AlertDialog.Title>
            </div>
            <AlertDialog.Close
              render={
                <Button iconOnly variant="tertiary" aria-label="Close confirmation dialog" tooltip="Close">
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </Button>
              }
            />
          </div>

          <AlertDialog.Description className="type-body">{description}</AlertDialog.Description>

          {auditNote && <div className="tw-recessed type-footnote">{auditNote}</div>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
            <Button variant="tertiary" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button variant={destructive ? 'destructive' : 'primary'} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
          </MotionModalContent>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export const ConfirmationModal = ConfirmDialog;
