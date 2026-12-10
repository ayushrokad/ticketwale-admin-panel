import type { Variants } from 'motion/react';
import { motionTransitions } from './transitions';

/**
 * Reusable Motion variants for Ticketwale Super Admin.
 * Designed to respect <MotionConfig reducedMotion="user"> (opacity remains intact
 * when transform motion is reduced).
 */
export const pageEntranceVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.gentle,
  },
};

export const cardEntranceVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.standard,
  },
};

export const popoverVariants: Variants = {
  initial: { opacity: 0, scale: 0.98, y: -2 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: motionTransitions.popover,
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: -2,
    transition: motionTransitions.fast,
  },
};

export const drawerRightVariants: Variants = {
  initial: { opacity: 0, x: 24 },
  animate: {
    opacity: 1,
    x: 0,
    transition: motionTransitions.drawer,
  },
  exit: {
    opacity: 0,
    x: 24,
    transition: motionTransitions.fast,
  },
};

export const interactiveTap = {
  scale: 0.985,
  transition: motionTransitions.fast,
};
