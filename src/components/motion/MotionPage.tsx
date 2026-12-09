import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { pageEntranceVariants, pageReducedVariants } from './motionPresets';

export interface MotionPageProps {
  routeKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared route-level entrance wrapper preserving shared shell stability
 * and reduced-motion accessibility.
 */
export function MotionPage({ routeKey, children, className = '' }: MotionPageProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      key={routeKey}
      className={`tw-motion-page ${className}`.trim()}
      variants={prefersReduced ? pageReducedVariants : pageEntranceVariants}
      initial="initial"
      animate="animate"
      style={{ display: 'flex', flexDirection: 'column', gap: 'inherit' }}
    >
      {children}
    </motion.div>
  );
}
