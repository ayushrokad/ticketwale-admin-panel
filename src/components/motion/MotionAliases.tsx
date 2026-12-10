import React from 'react';
import { Button, type ButtonProps } from '../ui/Button';
import { MotionModalContent, MotionDrawerContent, MotionPopoverContent, MotionTooltipContent, MotionList, MotionListItem, MotionFeedback } from './MotionOverlaysAndFeedback';

/**
 * Named motion primitive aliases backed by shared Ticketwale components
 * so zero parallel component libraries are created.
 */
export function MotionButton(props: ButtonProps) {
  return <Button {...props} />;
}

export function MotionIconButton(props: Omit<ButtonProps, 'iconOnly'>) {
  return <Button {...props} iconOnly />;
}

export function MotionModal(props: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return <MotionModalContent {...props} />;
}

export function MotionDrawer(props: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <MotionDrawerContent {...props} />;
}

export function MotionDropdown({ children }: { children: React.ReactNode }) {
  return <MotionPopoverContent variant="dropdown">{children}</MotionPopoverContent>;
}

export function MotionPopover({ children }: { children: React.ReactNode }) {
  return <MotionPopoverContent variant="popover">{children}</MotionPopoverContent>;
}

export function MotionTooltip({ children }: { children: React.ReactNode }) {
  return <MotionTooltipContent>{children}</MotionTooltipContent>;
}

export function MotionAccordion({ children }: { children: React.ReactNode }) {
  return <MotionFeedback>{children}</MotionFeedback>;
}

export {
  MotionModalContent,
  MotionDrawerContent,
  MotionPopoverContent,
  MotionTooltipContent,
  MotionList,
  MotionListItem,
  MotionFeedback,
};
