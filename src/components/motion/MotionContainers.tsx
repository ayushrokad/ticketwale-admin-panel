import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cardEntranceVariants, interactiveHover, interactiveTap, sectionEntranceVariants } from './motionPresets';

export interface MotionSectionProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function MotionSection({ children, className = '', style }: MotionSectionProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.section
      className={className}
      style={style}
      variants={prefersReduced ? undefined : sectionEntranceVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
    >
      {children}
    </motion.section>
  );
}

export interface MotionCardProps extends React.HTMLAttributes<HTMLElement> {
  interactive?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}

export const MotionCard = React.forwardRef<HTMLElement, MotionCardProps>(function MotionCard(
  { interactive = false, compact = false, className = '', children, ...rest },
  ref
) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.article
      ref={ref}
      variants={prefersReduced ? undefined : cardEntranceVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
      whileHover={interactive && !prefersReduced ? interactiveHover : undefined}
      whileTap={interactive && !prefersReduced ? interactiveTap : undefined}
      className={[
        'tw-card',
        compact ? 'tw-card-compact' : '',
        interactive ? 'tw-card-interactive' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.article>
  );
});
