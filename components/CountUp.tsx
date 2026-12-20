"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { EASE_SMOOTH } from "@/lib/motion";

/**
 * Smooth count-up for XP, streaks, scores and player counts.
 * Animates a plain number — no layout thrash — and honours reduced motion.
 */
export default function CountUp({
  value,
  duration = 1.1,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const current = useRef(0);

  useEffect(() => {
    if (reduce) {
      current.current = value;
      setDisplay(value);
      return;
    }

    const controls = animate(current.current, value, {
      duration,
      ease: EASE_SMOOTH,
      onUpdate: (latest) => {
        current.current = latest;
        setDisplay(latest);
      },
    });

    return () => controls.stop();
  }, [value, duration, reduce]);

  return (
    <span className={className}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
