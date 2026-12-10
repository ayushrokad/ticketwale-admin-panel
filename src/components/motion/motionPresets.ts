import type { TargetAndTransition, Variants } from 'motion/react';
import { motionTransitions } from './motionConfig';

export const pageEntranceVariants: Variants = {
  initial: { opacity: 0.92, y: 4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.fast,
  },
};

export const pageReducedVariants: Variants = {
  initial: { opacity: 0.98 },
  animate: {
    opacity: 1,
    transition: motionTransitions.instant,
  },
};

export const cardEntranceVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.standard,
  },
};

export const sectionEntranceVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.gentle,
  },
};

export const modalVariants: Variants = {
  initial: { opacity: 0, scale: 0.97, y: 4 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: motionTransitions.standard,
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 2,
    transition: motionTransitions.fast,
  },
};

export const backdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: motionTransitions.fast },
  exit: { opacity: 0, transition: motionTransitions.instant },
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

export const dropdownVariants: Variants = popoverVariants;

export const tooltipVariants: Variants = {
  initial: { opacity: 0, y: 2 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.instant,
  },
  exit: {
    opacity: 0,
    transition: motionTransitions.instant,
  },
};

export const toastVariants: Variants = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: motionTransitions.standard,
  },
  exit: {
    opacity: 0,
    x: 16,
    transition: motionTransitions.fast,
  },
};

export const feedbackVariants: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.fast,
  },
};

export const listContainerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.03,
    },
  },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: motionTransitions.fast,
  },
};

export const interactiveHover: TargetAndTransition = {
  y: -1,
  transition: motionTransitions.fast,
};

export const interactiveTap: TargetAndTransition = {
  scale: 0.985,
  transition: motionTransitions.instant,
};

export const motionPresets = {
  pageEntrance: pageEntranceVariants,
  cardEntrance: cardEntranceVariants,
  sectionEntrance: sectionEntranceVariants,
  modal: modalVariants,
  backdrop: backdropVariants,
  drawer: drawerRightVariants,
  popover: popoverVariants,
  dropdown: dropdownVariants,
  tooltip: tooltipVariants,
  toast: toastVariants,
  feedback: feedbackVariants,
  listContainer: listContainerVariants,
  listItem: listItemVariants,
  hoverSubtle: interactiveHover,
  pressSubtle: interactiveTap,
} as const;
