"use client";

import { motion, useReducedMotion } from "framer-motion";
import { DUR, EASE_SMOOTH } from "@/lib/motion";

export interface HeadlineSegment {
  text: string;
  className?: string;
}

/**
 * Word-by-word masked headline reveal. Each word sits inside its own overflow
 * clip and slides up into view, so the line reads as if it is being typed out
 * from behind a mask. Renders an <h1>.
 */
export default function WordReveal({
  segments,
  className = "",
}: {
  segments: HeadlineSegment[];
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <h1 className={className}>
        {segments.map((segment, index) => (
          <span key={index} className={segment.className}>
            {segment.text}
            {index < segments.length - 1 ? " " : ""}
          </span>
        ))}
      </h1>
    );
  }

  const words = segments.flatMap((segment, segmentIndex) =>
    segment.text
      .split(/\s+/)
      .filter(Boolean)
      .map((word, wordIndex) => ({
        key: `${segmentIndex}-${wordIndex}`,
        text: word,
        className: segment.className,
      }))
  );

  return (
    <h1 className={className}>
      {words.map((word, index) => (
        <span key={word.key}>
          <span className="-mb-[0.18em] inline-block overflow-hidden align-bottom pb-[0.18em]">
            <motion.span
              className={`inline-block ${word.className ?? ""}`}
              initial={{ y: "110%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{
                duration: DUR.base,
                ease: EASE_SMOOTH,
                delay: 0.05 * index,
              }}
            >
              {word.text}
            </motion.span>
          </span>
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </h1>
  );
}
