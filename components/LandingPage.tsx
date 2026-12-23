"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { IconBolt, IconCrown, IconRefresh } from "./icons";

/* ── Palette: Deep Black × Deep Orange ──────────────────────────────────── */
const BG = "#050505";
const ORANGE = "#EA580C";
const ORANGE_BRIGHT = "#F97316";

const WORD = "QUESTIFY";
const WORD_LETTERS = WORD.split("");
const WORD_CENTER = (WORD_LETTERS.length - 1) / 2;

/* ── Spread / cropped wordmark ──────────────────────────────────────────── */

/** One wordmark glyph that spreads outward from centre + sinks on scroll. */
function MovingLetter({
  char,
  offset,
  progress,
}: {
  char: string;
  offset: number;
  progress: MotionValue<number>;
}) {
  const reduce = useReducedMotion();
  const x = useTransform(progress, [0, 1], [0, offset * 26]);
  const y = useTransform(progress, [0, 1], [-4, 26]);

  return (
    <motion.span
      className="block will-change-transform"
      style={reduce ? undefined : { x, y }}
    >
      {char}
    </motion.span>
  );
}

/** Oversized, full-width wordmark whose baseline is cropped by the box. */
function WordmarkShell({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full overflow-hidden"
      style={{ fontSize: "clamp(88px, 17vw, 250px)", height: "0.7em" }}
    >
      <div className="flex h-full w-full items-start justify-between font-wordmark font-extrabold leading-[0.78] text-[#FAFAFA]">
        {children}
      </div>
    </div>
  );
}

function SpreadWordmark({ progress }: { progress: MotionValue<number> }) {
  return (
    <WordmarkShell>
      {WORD_LETTERS.map((char, i) => (
        <MovingLetter
          key={i}
          char={char}
          offset={i - WORD_CENTER}
          progress={progress}
        />
      ))}
    </WordmarkShell>
  );
}

function CroppedWordmark() {
  return (
    <WordmarkShell>
      {WORD_LETTERS.map((char, i) => (
        <span key={i} className="block">
          {char}
        </span>
      ))}
    </WordmarkShell>
  );
}

/* ── Navigation ─────────────────────────────────────────────────────────── */

function Nav({ isSignedIn }: { isSignedIn: boolean }) {
  const links = [
    { label: "Features", href: "#features" },
    { label: "Modes", href: "#modes" },
    { label: "Specs", href: "#specs" },
  ];

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 h-[58px] border-b border-[#262626] bg-[#050505]/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between px-6">
        <Link
          href="/"
          className="font-wordmark text-lg font-extrabold tracking-[0.16em] text-[#FAFAFA]"
        >
          QUESTIFY<span className="text-[#EA580C]">.</span>
        </Link>

        <nav className="hidden items-center gap-8 font-mono text-[11px] uppercase tracking-[0.18em] md:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-[#FAFAFA]/60 transition-colors hover:text-[#EA580C]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <Link
          href={isSignedIn ? "/dashboard" : "/sign-in"}
          className="rounded-full bg-[#EA580C] px-5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#050505] transition-colors hover:bg-[#F97316]"
        >
          Start Quest
        </Link>
      </div>
    </header>
  );
}

/* ── Travelling emblem ──────────────────────────────────────────────────── */

function TravellingEmblem({ scope }: { scope: RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: scope,
    offset: ["start start", "end start"],
  });

  const x = useTransform(
    scrollYProgress,
    [0, 0.4, 0.75, 1],
    ["26vw", "-24vw", "20vw", "0vw"]
  );
  const y = useTransform(
    scrollYProgress,
    [0, 0.4, 0.75, 1],
    ["12vh", "-8vh", "16vh", "4vh"]
  );
  const rotate = useTransform(scrollYProgress, [0, 0.4, 0.75, 1], [-8, 12, -14, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.4, 0.75, 1], [1, 0.9, 1.06, 0.8]);
  const opacity = useTransform(scrollYProgress, [0, 0.7, 0.9, 1], [1, 1, 0.35, 0]);
  const visibility = useTransform(scrollYProgress, (v): "visible" | "hidden" =>
    v >= 0.995 ? "hidden" : "visible"
  );

  if (reduce) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y, rotate, scale, opacity, visibility }}
      className="pointer-events-none fixed left-1/2 top-1/2 z-30 -ml-[110px] -mt-[110px] h-[220px] w-[220px]"
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(234,88,12,0.30) 0%, rgba(154,52,18,0.16) 42%, rgba(5,5,5,0) 72%)",
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/avatars/avatar-4.png"
        alt=""
        className="relative h-full w-full object-contain drop-shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
      />
    </motion.div>
  );
}

/* ── Interactive modes demonstration ────────────────────────────────────── */

const MODES = [
  {
    id: "boss",
    label: "Boss Battles",
    Icon: IconCrown,
    blurb: "Face timed boss rounds inside a live room and walk away with bonus loot.",
    specs: ["Timed boss rounds", "Bonus loot on clear", "2–4 player lobbies"],
  },
  {
    id: "comeback",
    label: "Comeback Quest",
    Icon: IconRefresh,
    blurb:
      "Any quiz below 70% accuracy becomes a comeback — rebuilt on the same topic, never copy-pasted.",
    specs: [
      "Triggers below 70% accuracy",
      "Questions regenerated, not repeated",
      "Chain clears on a retake",
    ],
  },
  {
    id: "ai",
    label: "AI Quick Quiz",
    Icon: IconBolt,
    blurb:
      "Drop in a topic or a PDF and get an exam-grade quiz generated on demand in seconds.",
    specs: [
      "Generated on demand",
      "Wikipedia-grounded (RAG)",
      "JSON-schema validated",
    ],
  },
] as const;

type ModeId = (typeof MODES)[number]["id"];

const DRAW_CSS = `
.qs-mode-panel [data-draw] {
  stroke-dasharray: 2000;
  stroke-dashoffset: 2000;
}
`;

function ModeDiagram({ mode }: { mode: ModeId }) {
  return (
    <svg
      key={mode}
      viewBox="0 0 320 220"
      fill="none"
      stroke={ORANGE}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-full w-full"
    >
      {mode === "boss" ? (
        <>
          <path
            data-draw
            d="M160 30 L206 46 V104 C206 138 186 162 160 174 C134 162 114 138 114 104 V46 Z"
          />
          <path data-draw d="M134 132 L137 100 L150 114 L160 94 L170 114 L183 100 L186 132 Z" />
          <path data-draw d="M134 132 H186" />
          <path data-draw d="M104 192 H216" />
          <path data-draw d="M104 192 H152" stroke={ORANGE_BRIGHT} />
        </>
      ) : null}

      {mode === "comeback" ? (
        <>
          <path data-draw d="M160 58 A64 64 0 1 0 224 122" />
          <path data-draw d="M224 122 L232 104 M224 122 L206 116" />
          <path data-draw d="M118 176 V150" />
          <path data-draw d="M146 176 V126" />
          <path data-draw d="M174 176 V104" />
          <path data-draw d="M202 176 V138" />
          <path data-draw d="M104 176 H216" stroke={ORANGE_BRIGHT} />
        </>
      ) : null}

      {mode === "ai" ? (
        <>
          <path data-draw d="M160 104 L104 60" />
          <path data-draw d="M160 104 L216 60" />
          <path data-draw d="M160 104 L104 148" />
          <path data-draw d="M160 104 L216 148" />
          <path data-draw d="M146 104 A14 14 0 1 0 174 104 A14 14 0 1 0 146 104" />
          <path data-draw d="M96 60 A8 8 0 1 0 112 60 A8 8 0 1 0 96 60" />
          <path data-draw d="M208 60 A8 8 0 1 0 224 60 A8 8 0 1 0 208 60" />
          <path data-draw d="M96 148 A8 8 0 1 0 112 148 A8 8 0 1 0 96 148" />
          <path data-draw d="M208 148 A8 8 0 1 0 224 148 A8 8 0 1 0 208 148" />
          <path data-draw d="M168 162 L152 190 L166 190 L150 214" stroke={ORANGE_BRIGHT} />
        </>
      ) : null}
    </svg>
  );
}

/** Measures each path with getTotalLength() and draws it in over ~1.6s. */
function ModePanel({ mode }: { mode: ModeId }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const svg = svgRef.current;
    if (!svg) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shapes = Array.from(
      svg.querySelectorAll<SVGGeometryElement>("[data-draw]")
    );

    shapes.forEach((shape) => {
      let length = 0;
      try {
        length = shape.getTotalLength();
      } catch {
        length = 0;
      }
      if (!length) return;

      shape.style.strokeDasharray = `${length}`;

      if (reduce) {
        shape.style.strokeDashoffset = "0";
        return;
      }

      shape.style.transition = "none";
      shape.style.strokeDashoffset = `${length}`;
      // Force a reflow so the reset offset is committed before animating.
      void shape.getBoundingClientRect();
      shape.style.transition =
        "stroke-dashoffset 1.6s cubic-bezier(0.22, 1, 0.36, 1)";
      shape.style.strokeDashoffset = "0";
    });
  }, [inView, mode]);

  return (
    <div
      ref={wrapRef}
      className="qs-mode-panel relative overflow-hidden rounded-2xl border border-[#262626] bg-[#121212] p-8"
    >
      <style>{DRAW_CSS}</style>
      <div className="aspect-[320/220] w-full">
        <ModeDiagram mode={mode} />
      </div>
    </div>
  );
}

function ModesSection() {
  const [mode, setMode] = useState<ModeId>("boss");
  const active = MODES.find((entry) => entry.id === mode) ?? MODES[0];

  return (
    <section id="modes" className="relative border-t border-[#262626] px-6 py-24">
      <div className="mx-auto w-full max-w-7xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#EA580C]">
          Modes
        </p>
        <h2
          className="mt-4 max-w-3xl font-display font-extrabold tracking-tight text-[#FAFAFA]"
          style={{ fontSize: "clamp(28px, 3.6vw, 52px)", lineHeight: 1.06 }}
        >
          Three ways to test what you know.
        </h2>

        <div
          role="group"
          aria-label="Game modes"
          className="mt-8 flex flex-wrap gap-2"
        >
          {MODES.map((entry) => {
            const isActive = entry.id === mode;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setMode(entry.id)}
                className={[
                  "rounded-full border px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors",
                  isActive
                    ? "border-[#EA580C] bg-[#EA580C] text-[#050505]"
                    : "border-[#262626] text-[#FAFAFA]/60 hover:border-[#EA580C] hover:text-[#EA580C]",
                ].join(" ")}
              >
                {entry.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <ModePanel mode={mode} />

          <div>
            <p className="text-sm leading-relaxed text-[#FAFAFA]/60">
              {active.blurb}
            </p>
            <ul className="mt-6 border-t border-[#262626]">
              {active.specs.map((spec, index) => (
                <li
                  key={spec}
                  className="flex items-baseline gap-4 border-b border-[#262626] py-3"
                >
                  <span className="font-mono text-[11px] text-[#EA580C]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm text-[#FAFAFA]">{spec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Specs rows ─────────────────────────────────────────────────────────── */

const SPEC_ROWS = [
  {
    label: "Room Size",
    desc: "Live multiplayer quiz rooms you can host and race.",
    value: "2–4 Players",
  },
  {
    label: "Access Codes",
    desc: "Six-character codes with no look-alike characters.",
    value: "6-Char Codes",
  },
  {
    label: "Lock Window",
    desc: "Chosen avatars stay locked to keep identity stable.",
    value: "7 Days",
  },
  {
    label: "Question Regeneration",
    desc: "Comeback retakes are rebuilt, never copy-pasted.",
    value: "Non-Repeating",
  },
  {
    label: "Stack",
    desc: "Framework, authentication, and data layer.",
    value: "Next.js + Supabase",
  },
];

function SpecsSection() {
  return (
    <section id="specs" className="relative border-t border-[#262626] px-6 py-24">
      <div className="mx-auto w-full max-w-7xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#EA580C]">
          Specs
        </p>
        <h2
          className="mt-4 max-w-3xl font-display font-extrabold tracking-tight text-[#FAFAFA]"
          style={{ fontSize: "clamp(28px, 3.6vw, 52px)", lineHeight: 1.06 }}
        >
          Built to be measured.
        </h2>

        <dl className="mt-12 border-t border-[#262626]">
          {SPEC_ROWS.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 items-baseline gap-2 border-b border-[#262626] py-5 sm:grid-cols-[220px_1fr_auto] sm:gap-8"
            >
              <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#EA580C]">
                {row.label}
              </dt>
              <dd className="text-sm leading-relaxed text-[#FAFAFA]/55">
                {row.desc}
              </dd>
              <dd className="font-mono text-sm tabular-nums text-[#FAFAFA] sm:text-right">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ── Close ──────────────────────────────────────────────────────────────── */

function CloseSection({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section className="relative flex flex-col overflow-hidden border-t border-[#262626] px-6 pt-24">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-12 lg:flex-row lg:items-end lg:justify-between">
        <h2
          className="max-w-2xl font-display font-extrabold tracking-tight text-[#FAFAFA]"
          style={{ fontSize: "clamp(32px, 4.5vw, 64px)", lineHeight: 1.05 }}
        >
          Make studying the thing you actually{" "}
          <span className="text-[#EA580C]">come back to.</span>
        </h2>

        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
          <Link
            href={isSignedIn ? "/dashboard" : "/sign-up"}
            className="inline-flex items-center justify-center rounded-full bg-[#EA580C] px-7 py-3 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#F97316]"
          >
            Start your first quest
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-full border border-[#262626] px-7 py-3 text-sm font-semibold text-[#FAFAFA] transition-colors hover:border-[#EA580C] hover:text-[#EA580C]"
          >
            Join a Room
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-16 flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-[#262626] py-6 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FAFAFA]/40">
        <span>Questify</span>
        <span>Next.js · Supabase · Clerk</span>
      </div>

      <CroppedWordmark />
    </section>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */

const HERO_STRIP = [
  "2–4 Players",
  "6-Char Codes",
  "Adaptive Comeback",
  "TFI Avatars",
];

export default function LandingPage({ isSignedIn }: { isSignedIn: boolean }) {
  const heroRef = useRef<HTMLElement>(null);
  const scopeRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  return (
    <div
      className="relative min-h-screen text-[#FAFAFA]"
      style={{ backgroundColor: BG }}
    >
      <Nav isSignedIn={isSignedIn} />

      <div ref={scopeRef} className="relative">
        <TravellingEmblem scope={scopeRef} />

        {/* Hero + spread wordmark */}
        <section
          ref={heroRef}
          className="relative flex min-h-[calc(100vh-58px)] flex-col overflow-hidden pt-[58px]"
        >
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-16">
            <div className="max-w-full lg:max-w-[52vw]">
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#EA580C]">
                Daily learning quests
              </p>
              <h1
                className="mt-6 font-display font-extrabold tracking-tight text-[#FAFAFA]"
                style={{ fontSize: "clamp(36px, 5vw, 72px)", lineHeight: 1.02 }}
              >
                Turn any topic into a{" "}
                <span className="text-[#EA580C]">quest</span> you actually finish.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#FAFAFA]/60">
                Questify turns topics and PDFs into adaptive quizzes, boss
                battles and live multiplayer rooms — with a comeback path for the
                ones you miss.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={isSignedIn ? "/dashboard" : "/sign-up"}
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-7 py-3 text-sm font-semibold text-[#050505] transition-colors hover:bg-[#F97316]"
                >
                  Begin Quest
                  <span className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-full border border-[#262626] px-7 py-3 text-sm font-semibold text-[#FAFAFA] transition-colors hover:border-[#EA580C] hover:text-[#EA580C]"
                >
                  Join a Room
                </Link>
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-7xl border-t border-[#262626] px-6 py-5">
            <ul className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FAFAFA]/50">
              {HERO_STRIP.map((item, index) => (
                <li key={item} className="flex items-center gap-3">
                  {index > 0 ? (
                    <span aria-hidden="true" className="text-[#262626]">
                      ·
                    </span>
                  ) : null}
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <SpreadWordmark progress={scrollYProgress} />
        </section>

        {/* Two-column argument */}
        <section
          id="features"
          className="relative border-t border-[#262626] px-6 py-24"
        >
          <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#EA580C]">
                Features
              </p>
              <h2
                className="mt-4 font-display font-extrabold tracking-tight text-[#FAFAFA]"
                style={{ fontSize: "clamp(28px, 3.6vw, 52px)", lineHeight: 1.06 }}
              >
                Most apps make you grind. Questify makes you return.
              </h2>
            </div>
            <div className="lg:pt-2">
              <p className="text-base leading-relaxed text-[#FAFAFA]/60">
                Every quiz adapts to how you actually perform. Miss questions and
                the quiz turns into a comeback target; clear it and the streak,
                XP and loot all move forward with you.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#FAFAFA]/60">
                Questions are generated fresh from your topic — grounded, fact
                checked and deduplicated — so the material stays on subject and
                never lets you memorise the answer key.
              </p>
            </div>
          </div>
        </section>
      </div>

      <ModesSection />
      <SpecsSection />
      <CloseSection isSignedIn={isSignedIn} />
    </div>
  );
}
