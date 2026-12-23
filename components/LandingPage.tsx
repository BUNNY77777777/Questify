"use client";

import Link from "next/link";
import { useEffect } from "react";

/* ── Questify landing: three pinned scroll stages, Didone editorial ───────
   Ground #050505 · Bands #0D0D0D / #111111 / #141414 · Ink #F5F5F0 / #A3A3A3
   Hairline rgba(245,245,240,0.14) · Accent #EA580C · Highlight #F97316
   Bodoni Moda (display + tracked furniture) · Caveat Brush (3 moments max). */

const HAIRLINE = "rgba(245, 245, 240, 0.14)";

/* Caveat Brush appears exactly 3 times on the page. */
const CAVEAT = {
  stage1Overline: "Turn studying into a rivalry",
  statement: "— every single day.",
  close: "let's go.",
} as const;

const STRAPS = ["2–4 PLAYERS", "6-CHAR CODES", "TFI AVATARS"] as const;

const STAGE3_ROWS = [
  { idx: "01", name: "Boss Battles", meta: "2–4 Players" },
  { idx: "02", name: "Comeback Quest", meta: "Non-Repeating" },
  { idx: "03", name: "TFI Avatars", meta: "7-Day Lock" },
  { idx: "04", name: "AI Quick Quiz", meta: "Instant Grading" },
] as const;

const SPECS = [
  {
    name: "Room Size",
    desc: "Live multiplayer quiz rooms you can host and race.",
    value: "2–4 Players",
  },
  {
    name: "Access Codes",
    desc: "Six-character codes with no look-alike characters.",
    value: "6-Char Codes",
  },
  {
    name: "Lock Window",
    desc: "Chosen avatars stay locked to keep identity stable.",
    value: "7 Days",
  },
  {
    name: "Question Regeneration",
    desc: "Comeback retakes are rebuilt, never copy-pasted.",
    value: "Non-Repeating",
  },
  {
    name: "Stack",
    desc: "Framework, authentication, and data layer.",
    value: "Next.js + Supabase",
  },
] as const;

const FAQ = [
  {
    q: "What is Questify?",
    a: "Questify turns topics and PDFs into adaptive quizzes, boss battles, and live multiplayer rooms — with a comeback path for the questions you miss.",
  },
  {
    q: "How do Comeback Quests work?",
    a: "Any quiz below 70% accuracy becomes a comeback target. Questions are regenerated from the same topic, never repeated, so you can't memorise the answer key.",
  },
  {
    q: "What are TFI Avatars?",
    a: "TFI (The Final Image) avatars are your persistent identity in rooms. Once chosen, they lock for 7 days to keep rivals recognisable across matches.",
  },
  {
    q: "How many players can join a room?",
    a: "Boss battle rooms support 2–4 players. Share the 6-character code to invite rivals and race through timed rounds.",
  },
] as const;

const STATEMENT_COLUMNS = [
  {
    t: "Adaptive",
    d: "Every quiz reshapes itself around the questions you miss.",
  },
  {
    t: "Social",
    d: "Boss battles turn solo study into a live rivalry.",
  },
  {
    t: "Persistent",
    d: "Locked avatars and comeback streaks carry across sessions.",
  },
] as const;

/* ── Helpers ────────────────────────────────────────────────────────────── */

/** Split a phrase into per-word spans that rise on reveal (38ms stagger). */
function Words({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  return (
    <span className={className}>
      {words.map((w, i) => (
        <span
          key={i}
          data-rev
          className="inline-block"
          style={{ transitionDelay: `${i * 38}ms` }}
        >
          {w}
          {i < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  );
}

/** Full-bleed dark Questify/TFI visual composed from available avatars. */
function FullBleedVisual({
  src,
  className,
}: {
  src: string;
  className?: string;
}) {
  return (
    <div className={`absolute inset-0 overflow-hidden ${className ?? ""}`}>
      <div className="absolute inset-0 bg-[#050505]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-55"
        style={{ filter: "grayscale(0.1) contrast(1.05)", objectPosition: "center top" }}
      />
      {/* Editorial scrim — keeps type crisp, no neon glow. */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/55 via-[#050505]/25 to-[#050505]/75" />
    </div>
  );
}

function Nav({ isSignedIn }: { isSignedIn: boolean }) {
  const links = [
    { label: "Modes", href: "#mechanics" },
    { label: "Specs", href: "#specs" },
    { label: "FAQ", href: "#faq" },
  ];

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 h-[58px] border-b bg-[#050505]/85 backdrop-blur-md"
      style={{ borderColor: HAIRLINE }}
    >
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between px-6">
        <Link
          href="/"
          className="font-display text-lg font-medium tracking-[0.14em] text-[#F5F5F0]"
        >
          QUESTIFY<span className="text-[#EA580C]">.</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="furniture text-[#A3A3A3] transition-colors hover:text-[#EA580C]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <Link
          href={isSignedIn ? "/dashboard" : "/sign-in"}
          className="bg-[#EA580C] px-5 py-2 furniture text-[#050505] transition-colors hover:bg-[#F97316]"
        >
          Start Quest
        </Link>
      </div>
    </header>
  );
}

/* ── Stage 1 — Poster Hero (300svh) ─────────────────────────────────────── */

function Stage1() {
  return (
    <section className="stage" style={{ height: "300svh" }}>
      <div className="stage-pin sticky top-0 h-[100svh] w-full overflow-hidden">
        <FullBleedVisual src="/avatars/avatar-4.png" className="stage1-img" />

        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 pt-[58px] text-center">
          <p className="script-mark stage1-overline text-3xl md:text-4xl">
            {CAVEAT.stage1Overline}
          </p>
          <h1
            className="stage1-wordmark mt-4 font-display font-semibold text-[#F5F5F0]"
            style={{
              fontSize:
                "min(clamp(3.5rem, 34vw, 20rem), calc(88vw / (8 * 0.60)))",
              whiteSpace: "nowrap",
              lineHeight: 0.8,
              letterSpacing: "-0.05em",
            }}
          >
            QUESTIFY
          </h1>
        </div>

        {/* Bottom straps */}
        <div
          className="absolute inset-x-0 bottom-0 z-10 border-t"
          style={{ borderColor: HAIRLINE }}
        >
          <div className="mx-auto grid w-full max-w-7xl grid-cols-3">
            {STRAPS.map((s, i) => (
              <div
                key={s}
                className="furniture px-6 py-4 text-[#F5F5F0]"
                style={
                  i > 0 ? { borderLeft: `1px solid ${HAIRLINE}` } : undefined
                }
              >
                {s}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Statement band (between Stage 1 & 2, #111111) ──────────────────────── */

function StatementBand() {
  return (
    <section
      className="px-6 py-24"
      style={{
        backgroundColor: "#111111",
        borderTop: `1px solid ${HAIRLINE}`,
        borderBottom: `1px solid ${HAIRLINE}`,
      }}
    >
      <div className="mx-auto w-full max-w-7xl">
        <p className="furniture text-[#EA580C]">Manifesto</p>
        <h2 className="mt-6 max-w-4xl font-display text-4xl font-medium leading-[1.1] text-[#F5F5F0] md:text-6xl">
          <Words
            text="Most apps make you grind. Questify makes you"
            className="block"
          />
          <span className="italic"> return.</span>
          <span className="script-mark mt-4 block text-3xl md:text-4xl">
            {CAVEAT.statement}
          </span>
        </h2>

        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {STATEMENT_COLUMNS.map((c) => (
            <div key={c.t}>
              <p className="furniture text-[#F5F5F0]">{c.t}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#A3A3A3]">
                {c.d}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Stage 2 — Bottom-up clip-path wipe (320svh) ────────────────────────── */

function Stage2() {
  return (
    <section className="stage" style={{ height: "320svh" }}>
      <div className="stage-pin sticky top-0 h-[100svh] w-full overflow-hidden bg-[#050505]">
        <div className="stage2-wipe absolute inset-0">
          <FullBleedVisual src="/avatars/avatar-5.png" />
        </div>

        <h2 className="stage2-headline absolute inset-0 z-10 flex items-center justify-center px-6 text-center font-display font-medium text-[#FFFFFF]">
          <Words
            text="Built for the ones who come back stronger."
            className="block"
          />
        </h2>

        <p className="stage2-caption furniture absolute bottom-8 left-6 z-10 max-w-md text-[#A3A3A3] md:left-12">
          Regenerated questions, persistent avatars, and a comeback built into
          every miss.
        </p>
      </div>
    </section>
  );
}

/* ── Specs table (between Stage 2 & 3, #0D0D0D) ─────────────────────────── */

function SpecsSection() {
  return (
    <section
      id="specs"
      className="px-6 py-24"
      style={{ backgroundColor: "#0D0D0D", borderTop: `1px solid ${HAIRLINE}` }}
    >
      <div className="mx-auto w-full max-w-7xl">
        <p className="furniture text-[#EA580C]">Specs</p>
        <h2 className="mt-4 font-display text-3xl font-medium text-[#F5F5F0] md:text-5xl">
          <Words text="Built to be measured." className="block" />
        </h2>

        <dl
          className="mt-12 border-t"
          style={{ borderColor: HAIRLINE }}
        >
          {SPECS.map((row) => (
            <div
              key={row.name}
              className="grid grid-cols-[1fr_auto] items-baseline gap-4 border-b py-5 md:grid-cols-[220px_1fr_auto] md:gap-8"
              style={{ borderColor: HAIRLINE }}
            >
              <dt className="furniture text-[#EA580C]">{row.name}</dt>
              <dd className="text-sm italic text-[#A3A3A3] md:col-start-2">
                {row.desc}
              </dd>
              <dd className="text-sm font-medium tabular-nums text-right text-[#EA580C]">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ── Stage 3 — Cumulative mechanics rows (360svh, #0A0A0A) ──────────────── */

function Stage3() {
  return (
    <section
      id="mechanics"
      className="stage"
      style={{ height: "360svh", backgroundColor: "#0A0A0A" }}
    >
      <div className="stage-pin sticky top-0 h-[100svh] w-full">
        <div className="mx-auto grid h-full w-full max-w-7xl grid-cols-1 gap-10 px-6 py-16 pt-[74px] lg:grid-cols-2 lg:gap-16">
          {/* Left column */}
          <div className="flex flex-col justify-center">
            <p className="furniture text-[#EA580C]">Mechanics</p>
            <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-[#F5F5F0] md:text-5xl">
              <Words
                text="Four moves that turn revision into ritual."
                className="block"
              />
            </h2>

            <div
              className="mt-10 border-t"
              style={{ borderColor: HAIRLINE }}
            >
              {STAGE3_ROWS.map((r) => (
                <div
                  key={r.idx}
                  data-row={r.idx}
                  className="stage3-row flex items-baseline gap-5 border-b py-5"
                  style={{ borderColor: HAIRLINE }}
                >
                  <span className="furniture w-8 tabular-nums text-[#EA580C]">
                    {r.idx}
                  </span>
                  <span className="font-display text-xl font-medium text-[#F5F5F0] md:text-2xl">
                    {r.name}
                  </span>
                  <span className="ml-auto furniture text-[#A3A3A3]">
                    {r.meta}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right column — 4/5 framed visual */}
          <div className="relative flex items-center justify-center">
            <div
              className="stage3-frame relative aspect-[4/5] w-full max-w-md overflow-hidden border"
              style={{ borderColor: HAIRLINE }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/avatars/avatar-3.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[#050505]/25" />
            </div>

            <span className="absolute bottom-6 left-6 z-10 bg-[#EA580C] px-4 py-2 furniture text-[#050505]">
              TFI · LOCKED
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── FAQ (native <details>, CSS-only + toggle) ──────────────────────────── */

function FaqSection() {
  return (
    <section
      id="faq"
      className="px-6 py-24"
      style={{ backgroundColor: "#050505", borderTop: `1px solid ${HAIRLINE}` }}
    >
      <div className="mx-auto w-full max-w-7xl">
        <p className="furniture text-[#EA580C]">FAQ</p>
        <h2 className="mt-4 font-display text-3xl font-medium text-[#F5F5F0] md:text-5xl">
          <Words text="Questions, answered." className="block" />
        </h2>

        <div
          className="mt-10 divide-y border-y"
          style={{ borderColor: HAIRLINE }}
        >
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary className="flex items-center justify-between gap-6 py-5">
                <span className="font-display text-lg font-medium text-[#F5F5F0] md:text-xl">
                  {f.q}
                </span>
                <span className="faq-toggle" aria-hidden="true" />
              </summary>
              <p className="pb-6 text-sm leading-relaxed text-[#A3A3A3]">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Close / CTA band (#0D0D0D) ─────────────────────────────────────────── */

function CloseSection({ isSignedIn }: { isSignedIn: boolean }) {
  const primary = isSignedIn ? "/dashboard" : "/sign-up";

  return (
    <section
      className="px-6 py-24"
      style={{ backgroundColor: "#0D0D0D", borderTop: `1px solid ${HAIRLINE}` }}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="max-w-2xl font-display text-4xl font-medium leading-[1.05] text-[#F5F5F0] md:text-6xl">
          <Words
            text="Make studying the thing you actually come back to."
            className="block"
          />
          <span className="script-mark mt-3 block text-3xl md:text-4xl">
            {CAVEAT.close}
          </span>
        </h2>

        <div className="flex flex-col items-start gap-6 lg:items-end">
          <div
            className="stage3-frame relative aspect-[3/4] w-40 overflow-hidden border md:w-48"
            style={{ borderColor: HAIRLINE }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/avatars/avatar-5.png"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: "center top" }}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={primary}
              className="inline-flex items-center justify-center bg-[#EA580C] px-7 py-3 furniture text-[#050505] transition-colors hover:bg-[#F97316]"
            >
              Enter Quest
            </Link>
            <Link
              href="/boss-battles"
              className="inline-flex items-center justify-center border px-7 py-3 furniture text-[#F5F5F0] transition-colors hover:border-[#EA580C] hover:text-[#EA580C]"
              style={{ borderColor: HAIRLINE }}
            >
              Boss Battles
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center justify-center border px-7 py-3 furniture text-[#F5F5F0] transition-colors hover:border-[#EA580C] hover:text-[#EA580C]"
              style={{ borderColor: HAIRLINE }}
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>

      <div
        className="mx-auto mt-16 flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 border-t py-6 furniture text-[#A3A3A3]"
        style={{ borderColor: HAIRLINE }}
      >
        <span>QUESTIFY.</span>
        <span>NEXT.JS · SUPABASE · CLERK</span>
      </div>
    </section>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */

export default function LandingPage({ isSignedIn }: { isSignedIn: boolean }) {
  /* One rAF-throttled scroll listener: writes --p to every .stage. */
  useEffect(() => {
    const stages = Array.from(
      document.querySelectorAll<HTMLElement>(".stage"),
    );
    let raf = 0;

    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const stage of stages) {
        const rect = stage.getBoundingClientRect();
        const range = rect.height - vh;
        const p = range > 0 ? Math.min(1, Math.max(0, -rect.top / range)) : 0;
        stage.style.setProperty("--p", p.toFixed(4));
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  /* One IntersectionObserver reveals all [data-rev] word spans. */
  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>("[data-rev]"),
    );
    if (!els.length) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      els.forEach((el) => el.classList.add("is-rev"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-rev");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="relative min-h-screen bg-[#050505] text-[#F5F5F0]">
      <Nav isSignedIn={isSignedIn} />

      <main>
        <Stage1 />
        <StatementBand />
        <Stage2 />
        <SpecsSection />
        <Stage3 />
        <FaqSection />
        <CloseSection isSignedIn={isSignedIn} />
      </main>
    </div>
  );
}
