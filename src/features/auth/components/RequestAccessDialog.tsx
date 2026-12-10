import { Dialog } from '@base-ui/react/dialog';
import { ShieldCheck, X } from 'lucide-react';
import { MotionModalContent } from '@/components/motion';
import { Button } from '@/components/ui/Button';

export function RequestAccessDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="overlay-backdrop" />
        <Dialog.Popup
          className="modal-panel surface-raised"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 62,
            width: 'min(480px, calc(100vw - 32px))',
          }}
        >
          <MotionModalContent style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div
              className="modal-panel-header"
              style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <ShieldCheck size={18} strokeWidth={1.75} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                <Dialog.Title className="type-title">Request Workspace Access</Dialog.Title>
              </div>
              <Button
                iconOnly
                variant="tertiary"
                aria-label="Close access request dialog"
                tooltip="Close"
                onClick={onClose}
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </div>

            <div className="modal-panel-body" style={{ gap: 'var(--space-3)' }}>
              <Dialog.Description className="type-body" style={{ margin: 0, color: 'var(--text-primary)' }}>
                Ticketwale Management Portal accounts are provisioned internally by an authorized
                Platform Owner or Organization Administrator. Public self-registration is disabled.
              </Dialog.Description>

              <div className="tw-recessed type-footnote" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <strong>How to obtain access:</strong>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <li>
                    <strong>Organizers, Admins, Sub Admins &amp; Gate Staff:</strong> Ask your
                    Organization Administrator to create your account in <em>Team Directory</em> and assign your role.
                  </li>
                  <li>
                    <strong>Super Admin / Platform Operations:</strong> Contact your Platform Owner to
                    invite your work email via <em>Platform Team</em>.
                  </li>
                </ul>
              </div>

              <p className="type-caption" style={{ margin: 0, color: 'var(--text-tertiary)' }}>
                Self-service access request submission is not configured in the current authentication API.
              </p>
            </div>

            <div className="modal-panel-footer">
              <Button variant="primary" onClick={onClose}>
                <span>Understood</span>
              </Button>
            </div>
          </MotionModalContent>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
