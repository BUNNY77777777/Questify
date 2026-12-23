"use client";

import {
  useState,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
} from "react";
import { motion } from "framer-motion";
import { SPRING_CRISP } from "@/lib/motion";

/**
 * Default chip sets, split across the two rows. Row 0 scrolls left, row 1
 * scrolls right; the component alternates direction/speed for extra rows too.
 */
const DEFAULT_ROWS: string[][] = [
  [
    "Cricket",
    "AI",
    "Anime",
    "Space",
    "Gaming",
    "Science",
    "Movies",
    "Music",
    "Technology",
    "History",
  ],
  [
    "Mathematics",
    "Geography",
    "Football",
    "Machine Learning",
    "Neural Networks",
    "Python",
    "DBMS",
    "Solar System",
  ],
];

/**
 * Uniquely-named keyframes + reduced-motion opt-out, rendered from inside the
 * component so nothing is added to the shared globals.css. Only `transform`
 * is animated (GPU friendly) via translate3d.
 */
const MARQUEE_CSS = `
@keyframes marquee-row-left {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-50%, 0, 0); }
}
@keyframes marquee-row-right {
  from { transform: translate3d(-50%, 0, 0); }
  to { transform: translate3d(0, 0, 0); }
}
@media (prefers-reduced-motion: reduce) {
  .topic-marquee-track { animation: none !important; }
}
`;

interface TopicMarqueeProps {
  className?: string;
  rows?: string[][];
}

interface MarqueeRowProps {
  items: string[];
  index: number;
  paused: boolean;
  onPauseChange: Dispatch<SetStateAction<number | null>>;
}

/** A single premium chip: crisp border, springs to 1.03x on hover. */
function TopicChip({ label }: { label: string }) {
  return (
    <motion.li
      whileHover={{ scale: 1.03 }}
      transition={SPRING_CRISP}
      className="shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-[#262626] bg-[#121212] px-4 py-2 text-sm text-[#FAFAFA] transition-colors duration-200 hover:border-[#F97316]"
    >
      {label}
    </motion.li>
  );
}

/**
 * One half of the track. Each half is padded by exactly one gap (`pr-3` ==
 * `gap-3`) so the two halves are identical width — translating the track by
 * -50% therefore lands on a pixel-identical frame and loops seamlessly.
 */
function TrackHalf({ items, clone }: { items: string[]; clone?: boolean }) {
  return (
    <ul className="flex shrink-0 gap-3 pr-3" aria-hidden={clone || undefined}>
      {items.map((label, i) => (
        <TopicChip key={`${i}-${label}`} label={label} />
      ))}
    </ul>
  );
}

function MarqueeRow({ items, index, paused, onPauseChange }: MarqueeRowProps) {
  const trackStyle: CSSProperties = {
    animationName: index % 2 === 0 ? "marquee-row-left" : "marquee-row-right",
    animationDuration: index % 2 === 0 ? "34s" : "46s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
    animationPlayState: paused ? "paused" : "running",
    willChange: "transform",
  };

  return (
    <div
      className="relative"
      onPointerEnter={() => onPauseChange(index)}
      onPointerLeave={() =>
        onPauseChange((current) => (current === index ? null : current))
      }
    >
      <div className="topic-marquee-track flex w-max" style={trackStyle}>
        <TrackHalf items={items} />
        <TrackHalf items={items} clone />
      </div>
    </div>
  );
}

export default function TopicMarquee({ className, rows }: TopicMarqueeProps) {
  const [pausedRow, setPausedRow] = useState<number | null>(null);
  const activeRows = rows && rows.length > 0 ? rows : DEFAULT_ROWS;

  return (
    <div
      className={`relative w-full overflow-hidden ${className ?? ""}`.trim()}
    >
      <style>{MARQUEE_CSS}</style>

      <div className="flex flex-col gap-4 py-6">
        {activeRows.map((items, index) => (
          <MarqueeRow
            key={index}
            items={items}
            index={index}
            paused={pausedRow === index}
            onPauseChange={setPausedRow}
          />
        ))}
      </div>

      {/* Edge fades blending the rows into the #050505 page background. */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28"
        style={{
          backgroundImage:
            "linear-gradient(to right, #050505, rgba(13, 13, 13, 0))",
        }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28"
        style={{
          backgroundImage:
            "linear-gradient(to left, #050505, rgba(13, 13, 13, 0))",
        }}
      />
    </div>
  );
}
