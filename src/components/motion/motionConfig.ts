import type { Transition } from 'motion/react';

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_SPRING_SUBTLE = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
} as const satisfies Transition;

export const motionTransitions = {
  instant: {
    duration: 0.1,
    ease: MOTION_EASE,
  } satisfies Transition,

  fast: {
    duration: 0.14,
    ease: MOTION_EASE,
  } satisfies Transition,

  standard: {
    duration: 0.2,
    ease: MOTION_EASE,
  } satisfies Transition,

  gentle: {
    duration: 0.24,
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

  tabSpring: MOTION_SPRING_SUBTLE,
} as const;

export const MOTION_LIMITS = {
  maxStaggerItems: 12,
  staggerStepSeconds: 0.03,
} as const;
