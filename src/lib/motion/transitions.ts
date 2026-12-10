import type { Transition } from 'motion/react';

/**
 * Centralized Motion transition tokens for Ticketwale Super Admin.
 * Subtle, restrained, enterprise-SaaS timing — never bouncy or distracting.
 */
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const motionTransitions = {
  fast: {
    duration: 0.14,
    ease: MOTION_EASE,
  } satisfies Transition,

  standard: {
    duration: 0.2,
    ease: MOTION_EASE,
  } satisfies Transition,

  gentle: {
    duration: 0.26,
    ease: MOTION_EASE,
  } satisfies Transition,

  drawer: {
    duration: 0.24,
    ease: MOTION_EASE,
  } satisfies Transition,

  popover: {
    duration: 0.14,
    ease: MOTION_EASE,
  } satisfies Transition,
} as const;
