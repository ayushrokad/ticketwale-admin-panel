import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  drawerRightVariants,
  dropdownVariants,
  feedbackVariants,
  listContainerVariants,
  listItemVariants,
  modalVariants,
  motionPresets,
  popoverVariants,
  tooltipVariants,
} from './motionPresets';
import { MOTION_LIMITS } from './motionConfig';

export const MotionModalContent = React.forwardRef<
  HTMLDivElement,
  { children: React.ReactNode; className?: string; style?: React.CSSProperties }
>(function MotionModalContent({ children, className = '', style }, ref) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      className={className}
      style={style}
      variants={prefersReduced ? undefined : modalVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
      exit={prefersReduced ? undefined : 'exit'}
    >
      {children}
    </motion.div>
  );
});

export function MotionDrawerContent({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={prefersReduced ? undefined : drawerRightVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
      exit={prefersReduced ? undefined : 'exit'}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function MotionPopoverContent({
  children,
  variant = 'popover',
}: {
  children: React.ReactNode;
  variant?: 'popover' | 'dropdown';
}) {
  const prefersReduced = useReducedMotion();
  const v = variant === 'dropdown' ? dropdownVariants : popoverVariants;
  return (
    <motion.div
      variants={prefersReduced ? undefined : v}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
      exit={prefersReduced ? undefined : 'exit'}
    >
      {children}
    </motion.div>
  );
}

export function MotionTooltipContent({ children }: { children: React.ReactNode }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={prefersReduced ? undefined : tooltipVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
    >
      {children}
    </motion.div>
  );
}

export function MotionList({
  children,
  itemCount,
  className = '',
  style,
}: {
  children: React.ReactNode;
  itemCount?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const prefersReduced = useReducedMotion();
  const enableStagger = !prefersReduced && (itemCount === undefined || itemCount <= MOTION_LIMITS.maxStaggerItems);

  return (
    <motion.div
      className={className}
      style={style}
      variants={enableStagger ? listContainerVariants : undefined}
      initial={enableStagger ? 'initial' : undefined}
      animate={enableStagger ? 'animate' : undefined}
    >
      {children}
    </motion.div>
  );
}

export function MotionListItem({
  children,
  className = '',
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      variants={prefersReduced ? undefined : listItemVariants}
    >
      {children}
    </motion.div>
  );
}

export function MotionFeedback({
  children,
  className = '',
  style,
  role,
  'aria-live': ariaLive,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  role?: React.AriaRole;
  'aria-live'?: 'off' | 'polite' | 'assertive';
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      role={role}
      aria-live={ariaLive}
      className={className}
      style={style}
      variants={prefersReduced ? undefined : feedbackVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
    >
      {children}
    </motion.div>
  );
}

export { motionPresets };
