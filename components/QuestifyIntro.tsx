"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { EASE_SMOOTH } from "@/lib/motion";

const STORAGE_KEY = "questify:intro";
const WORD = "QUESTIFY";
const LETTERS = WORD.split("");

// Whole overlay lifetime stays under 1.5s.
const PLAY_MS = 1050;
const LEAVE_MS = 400;
const REDUCED_PLAY_MS = 450;
const REDUCED_LEAVE_MS = 320;

interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
}

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  playing: { opacity: 1, transition: { duration: 0.3, ease: EASE_SMOOTH } },
  leaving: { opacity: 0, transition: { duration: 0.3, ease: EASE_SMOOTH } },
};

const compositionVariants: Variants = {
  hidden: { opacity: 1, scale: 1 },
  playing: { opacity: 1, scale: 1 },
  leaving: {
    opacity: 0,
    scale: 1.12,
    transition: { duration: 0.4, ease: EASE_SMOOTH },
  },
};

const wordVariants: Variants = {
  hidden: {},
  playing: { transition: { staggerChildren: 0.04, delayChildren: 0.2 } },
};

const letterVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  playing: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: EASE_SMOOTH },
  },
};

const lineVariants: Variants = {
  hidden: { scaleX: 0 },
  playing: {
    scaleX: 1,
    transition: { delay: 0.6, duration: 0.45, ease: EASE_SMOOTH },
  },
};

const particleVariants: Variants = {
  hidden: (p: Particle) => ({ opacity: 0, x: p.x, y: p.y }),
  playing: (p: Particle) => ({
    opacity: [0, 0.7, 0],
    x: 0,
    y: 0,
    transition: { duration: 0.9, delay: 0.1, ease: EASE_SMOOTH },
  }),
  leaving: { opacity: 0 },
};

/**
 * Brief cinematic first-visit intro. Shown at most once per browser session,
 * only on the landing and dashboard routes, and always unmounts itself.
 */
export default function QuestifyIntro() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<"playing" | "leaving">("playing");

  const allowed = pathname === "/" || pathname === "/dashboard";

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const radius = 120 + ((i * 37) % 100);
        return {
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius,
          size: 2 + (i % 3),
          color: i % 2 === 0 ? "#C8323F" : "#F4F4F5",
        };
      }),
    [],
  );

  // Gate on route + session, then start.
  useEffect(() => {
    if (!allowed || typeof window === "undefined") return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY)) return;
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      return;
    }
    setMounted(true);
    setPhase("playing");
  }, [allowed]);

  // Auto-advance to the exit state.
  useEffect(() => {
    if (!mounted || phase !== "playing") return;
    const timer = window.setTimeout(
      () => setPhase("leaving"),
      reduceMotion ? REDUCED_PLAY_MS : PLAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [mounted, phase, reduceMotion]);

  // Guarantee unmount once leaving finishes.
  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = window.setTimeout(
      () => setMounted(false),
      reduceMotion ? REDUCED_LEAVE_MS : LEAVE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase, reduceMotion]);

  if (!allowed || !mounted) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="questify-intro"
        aria-hidden="true"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0D0D0D]"
        variants={backdropVariants}
        initial="hidden"
        animate={phase}
        exit="leaving"
      >
        {reduceMotion ? null : (
          <motion.div
            className="relative flex flex-col items-center"
            variants={compositionVariants}
            initial="hidden"
            animate={phase}
          >
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {particles.map((particle, i) => (
                <motion.span
                  key={i}
                  custom={particle}
                  variants={particleVariants}
                  className="absolute rounded-full"
                  style={{
                    width: particle.size,
                    height: particle.size,
                    backgroundColor: particle.color,
                  }}
                />
              ))}
            </div>

            <motion.h1
              className="font-wordmark relative flex text-4xl font-extrabold tracking-[0.16em] text-[#F4F4F5]"
              variants={wordVariants}
            >
              {LETTERS.map((letter, i) => (
                <motion.span
                  key={i}
                  variants={letterVariants}
                  className={i === 0 ? "text-[#C8323F]" : undefined}
                >
                  {letter}
                </motion.span>
              ))}
            </motion.h1>

            <motion.span
              className="mt-4 block h-px w-48 origin-left bg-gradient-to-r from-transparent via-[#C8323F] to-transparent"
              variants={lineVariants}
            />
          </motion.div>
        )}

        <button
          type="button"
          onClick={() => setPhase("leaving")}
          className="absolute right-6 bottom-6 text-xs text-[#A1A1AA] transition-colors hover:text-[#F4F4F5]"
        >
          Skip
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
