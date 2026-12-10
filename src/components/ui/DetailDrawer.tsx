import React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { MotionDrawerContent } from '../motion';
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
          className="drawer-panel surface-raised"
          style={{ position: 'fixed', top: 0, right: 0, zIndex: 61 }}
        >
          <MotionDrawerContent
            style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
          >
            <div className="drawer-panel-header">
              <div style={{ minWidth: 0 }}>
                <Dialog.Title className="type-title">{title}</Dialog.Title>
                {subtitle && (
                  <Dialog.Description className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>
                    {subtitle}
                  </Dialog.Description>
                )}
              </div>
              <Dialog.Close
                render={
                  <Button iconOnly variant="tertiary" aria-label="Close drawer" tooltip="Close">
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                }
              />
            </div>

            <div className="drawer-panel-body">{children}</div>

            {footer ? <div className="drawer-panel-footer">{footer}</div> : null}
          </MotionDrawerContent>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
