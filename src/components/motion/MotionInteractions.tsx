import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { motionTransitions } from './motionConfig';
import { interactiveTap } from './motionPresets';

export interface MotionTableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  clickable?: boolean;
  selected?: boolean;
  children: React.ReactNode;
}

/**
 * Shared row interaction wrapper preserving layout alignment and table performance
 * (zero per-row mount animation on datasets).
 */
export function MotionTableRow({
  clickable = false,
  selected = false,
  className = '',
  children,
  ...rest
}: MotionTableRowProps) {
  return (
    <tr
      className={[
        clickable ? 'tw-row-clickable' : '',
        selected ? 'tw-row-selected' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </tr>
  );
}

export interface MotionButtonWrapperProps {
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const MotionTapWrapper = React.forwardRef<HTMLSpanElement, MotionButtonWrapperProps>(
  function MotionTapWrapper({ disabled = false, className = '', children }, ref) {
    const prefersReduced = useReducedMotion();
    return (
      <motion.span
        ref={ref}
        className={className}
        style={{ display: 'inline-flex' }}
        whileTap={!disabled && !prefersReduced ? interactiveTap : undefined}
        transition={motionTransitions.fast}
      >
        {children}
      </motion.span>
    );
  }
);

export function MotionTabHighlight({ layoutId }: { layoutId: string }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return null;
  return (
    <motion.span
      layoutId={layoutId}
      className="tw-motion-tab-pill"
      transition={motionTransitions.tabSpring}
      aria-hidden="true"
    />
  );
}
