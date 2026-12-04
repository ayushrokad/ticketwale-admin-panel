import React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { RotateCcw, X } from 'lucide-react';
import { Button } from './Button';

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
          className="filter-drawer"
          style={{ position: 'fixed', top: 0, right: 0, zIndex: 61 }}
        >
          <div className="filter-drawer-header">
            <div className="tw-flex-col tw-gap-1">
              <div className="tw-flex-row tw-gap-2">
                <Dialog.Title className="type-title">{title}</Dialog.Title>
                {activeCount > 0 ? <span className="filter-btn-count">{activeCount}</span> : null}
              </div>
              {subtitle ? (
                <Dialog.Description className="type-footnote" style={{ color: 'var(--text-secondary)' }}>
                  {subtitle}
                </Dialog.Description>
              ) : null}
            </div>
            <Dialog.Close
              render={
                <Button iconOnly variant="tertiary" aria-label="Close filters" tooltip="Close">
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </Button>
              }
            />
          </div>

          <div className="filter-drawer-body">{children}</div>

          <div className="filter-drawer-footer">
            <Button variant="tertiary" onClick={onReset}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>{resetLabel}</span>
            </Button>
            <div className="tw-flex-row tw-gap-2">
              <Button variant="tertiary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" onClick={onApply}>
                {applyLabel}
              </Button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
