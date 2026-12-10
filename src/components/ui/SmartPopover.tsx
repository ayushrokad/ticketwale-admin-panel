import React from 'react';
import { Popover } from '@base-ui/react/popover';
import { MotionPopoverContent } from '../motion';

export interface SmartPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor: React.RefObject<HTMLElement | null>;
  align?: 'left' | 'right';
  preferredSide?: 'bottom' | 'top';
  matchAnchorWidth?: boolean;
  minWidth?: number;
  maxWidth?: number;
  maxHeight?: number;
  className?: string;
  role?: React.AriaRole;
  ariaLabel?: string;
  children: React.ReactNode;
}

/**
 * Shared intelligent positioning layer built on Base UI Popover (@floating-ui/react-dom).
 * - Renders via Portal to escape overflow-hidden drawers/tables (standardized z-index: 75)
 * - Automatically flips vertically (bottom <-> top) and shifts horizontally inside viewport
 * - Constrains max-height to Floating UI's --available-height with internal scrolling
 * - Repositions dynamically on resize and parent/window scroll
 */
export function SmartPopover({
  open,
  onOpenChange,
  anchor,
  align = 'left',
  preferredSide = 'bottom',
  matchAnchorWidth = false,
  minWidth,
  maxWidth = 380,
  maxHeight = 320,
  className = '',
  role,
  ariaLabel,
  children,
}: SmartPopoverProps) {
  return (
    <Popover.Root
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
      modal={false}
    >
      <Popover.Portal>
        <Popover.Positioner
          anchor={anchor}
          side={preferredSide}
          align={align === 'right' ? 'end' : 'start'}
          sideOffset={6}
          collisionPadding={10}
          sticky
          collisionAvoidance={{
            side: 'flip',
            align: 'shift',
            fallbackAxisSide: 'start',
          }}
          style={{ zIndex: 75 }}
        >
          <Popover.Popup
            role={role}
            aria-label={ariaLabel}
            className={`tw-ctrl-popover tw-floating-popup ${className}`.trim()}
            style={{
              minWidth: matchAnchorWidth ? 'var(--anchor-width)' : minWidth,
              width: matchAnchorWidth ? 'max(var(--anchor-width), max-content)' : undefined,
              maxWidth: `min(${maxWidth}px, var(--available-width, 94vw))`,
              maxHeight: `min(${maxHeight}px, var(--available-height, 90vh))`,
              overflowY: 'auto',
            }}
          >
            <MotionPopoverContent variant="popover">
              {children}
            </MotionPopoverContent>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
