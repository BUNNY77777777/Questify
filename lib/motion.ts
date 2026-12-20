// Shared motion tokens for QUESTIFY.
//
// House rule: only GPU-friendly properties are animated — `transform`,
// `opacity` and `clip-path`. No width/height/top/left keyframes anywhere.

import type { Transition, Variants } from "framer-motion";

/** One smooth cubic-bezier used for almost every entrance/reveal. */
export const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** One crisp spring used for interactive/pointer feedback. */
export const SPRING_CRISP = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.6,
} satisfies Transition;

export const DUR = {
  fast: 0.14,
  base: 0.38,
  slow: 0.65,
} as const;

/** Fade + rise entrance. `delay` keeps staggered lists terse. */
export function fadeUp(delay = 0, distance = 14): Variants {
  return {
    hidden: { opacity: 0, y: distance },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: DUR.base, ease: EASE_SMOOTH, delay },
    },
  };
}

/** Parent variant that staggers `fadeUp` children. */
export function staggerParent(stagger = 0.05, delayChildren = 0): Variants {
  return {
    hidden: {},
    show: {
      transition: { staggerChildren: stagger, delayChildren },
    },
  };
}

/** Reveal a masked line: slides up from behind its own overflow clip. */
export function maskUp(delay = 0): Variants {
  return {
    hidden: { y: "110%" },
    show: {
      y: "0%",
      transition: { duration: DUR.base, ease: EASE_SMOOTH, delay },
    },
  };
}

/** Standard viewport trigger so sections animate once, slightly early. */
export const VIEWPORT_ONCE = { once: true, amount: 0.25 } as const;

/** Press feedback used on every primary CTA. */
export const TAP_PRESS = {
  scale: 0.97,
  transition: { duration: 0.1, ease: EASE_SMOOTH },
} as const;
