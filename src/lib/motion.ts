import type { Transition, Variants } from "framer-motion";

/**
 * Shared Resumix Motion System
 * Rules:
 * - Animate `transform` and `opacity` only (plus GPU-composited `layoutId` indicators).
 * - Respect `prefers-reduced-motion` via MotionConfig + useReducedMotion.
 * - Use ONE choreographed hero load sequence and action-driven feedback only —
 *   no repetitive fade-up wrappers on every scroll section.
 */
export const MOTION_EASE = {
  editorial: [0.22, 1, 0.36, 1] as const,
  snappy: [0.2, 0.8, 0.2, 1] as const,
};

export const MOTION_SPRINGS = {
  snappy: {
    type: "spring",
    stiffness: 420,
    damping: 32,
    mass: 0.8,
  } satisfies Transition,
  gentle: {
    type: "spring",
    stiffness: 260,
    damping: 28,
    mass: 0.9,
  } satisfies Transition,
};

export const HERO_SEQUENCE: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
};

export const HERO_ITEM: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.32,
      ease: MOTION_EASE.editorial,
    },
  },
};

export const TEMPLATE_SWAP: Variants = {
  initial: { opacity: 0, y: 6, scale: 0.992 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: MOTION_EASE.editorial },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.992,
    transition: { duration: 0.15, ease: MOTION_EASE.editorial },
  },
};

export const PANEL_TRANSITION: Variants = {
  initial: { opacity: 0, x: 14 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.22, ease: MOTION_EASE.editorial },
  },
  exit: {
    opacity: 0,
    x: -14,
    transition: { duration: 0.16, ease: MOTION_EASE.editorial },
  },
};
