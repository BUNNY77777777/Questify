"use client";

import { MotionConfig } from "framer-motion";

/**
 * App-wide motion configuration. `reducedMotion="user"` makes Framer Motion
 * honour the OS "reduce motion" setting: transform animations are skipped and
 * only opacity changes remain.
 */
export default function MotionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </MotionConfig>
  );
}
