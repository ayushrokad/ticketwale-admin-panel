import React from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { MotionTooltipContent } from '../motion';

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  delay?: number;
}

export function Tooltip({ content, children, side = 'top', delay = 250 }: TooltipProps) {
  return (
    <BaseTooltip.Provider delay={delay}>
      <BaseTooltip.Root>
        <BaseTooltip.Trigger render={children} />
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner side={side} sideOffset={6} style={{ zIndex: 80 }}>
            <BaseTooltip.Popup
              className="type-caption"
              style={{
                padding: '4px 10px',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'var(--primitive-neutral-900)',
                color: 'var(--primitive-neutral-0)',
                boxShadow: 'var(--shadow-sm)',
                pointerEvents: 'none',
              }}
            >
              <MotionTooltipContent>{content}</MotionTooltipContent>
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      </BaseTooltip.Root>
    </BaseTooltip.Provider>
  );
}
