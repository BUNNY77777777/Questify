"use client";

import { motion } from "framer-motion";
import { DUR, EASE_SMOOTH, VIEWPORT_ONCE } from "@/lib/motion";

/**
 * Drop-in replacement for a card/section <div> that fades and rises into place.
 * Pass the same className the element used to have — Reveal *is* the element.
 */
export default function Reveal({
  children,
  className = "",
  delay = 0,
  distance = 14,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: DUR.base, ease: EASE_SMOOTH, delay }}
    >
      {children}
    </motion.div>
  );
}
