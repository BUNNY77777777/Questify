"use client";

import { useEffect, useRef, type ComponentType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";
import { EASE_SMOOTH } from "@/lib/motion";
import {
  IconBrain,
  IconCrown,
  IconFlame,
  IconPuzzle,
  IconTrophy,
  IconUsers,
} from "./icons";

type Side = "left" | "right";

interface Feature {
  title: string;
  body: string;
  eyebrow: string;
  side: Side;
  row: number;
  Icon: ComponentType<{ className?: string }>;
}

// The six product pillars, split three-per-side. `row` (0/1/2) drives the
// vertical stagger so the cards read as a fan once they spread out.
const FEATURES: Feature[] = [
  {
    title: "Adaptive Quizzes",
    body: "Questions that refine to your level as you play.",
    eyebrow: "Practice",
    side: "left",
    row: 0,
    Icon: IconPuzzle,
  },
  {
    title: "AI Question Engine",
    body: "Exam-grade questions generated fresh on demand.",
    eyebrow: "Generate",
    side: "left",
    row: 1,
    Icon: IconBrain,
  },
  {
    title: "Boss Battles",
    body: "Face timed boss rounds for bonus loot.",
    eyebrow: "Challenge",
    side: "left",
    row: 2,
    Icon: IconCrown,
  },
  {
    title: "Streaks & XP",
    body: "Daily streaks and XP that compound your progress.",
    eyebrow: "Momentum",
    side: "right",
    row: 0,
    Icon: IconFlame,
  },
  {
    title: "Leaderboards",
    body: "Climb global and classroom rankings weekly.",
    eyebrow: "Compete",
    side: "right",
    row: 1,
    Icon: IconTrophy,
  },
  {
    title: "Multiplayer Rooms",
    body: "Host live quiz rooms and race your friends.",
    eyebrow: "Together",
    side: "right",
    row: 2,
    Icon: IconUsers,
  },
];

const AVATAR = "/avatars/avatar-3.png";

// Soft crimson bloom sitting behind the hero avatar.
const GLOW =
  "radial-gradient(circle at 50% 50%, rgba(251,146,60,0.32) 0%, rgba(154,52,18,0.16) 34%, rgba(234,88,12,0.06) 56%, rgba(13,13,13,0) 74%)";

// Thin orbital rings — sizes double as the CSS box; centring is done with
// negative margins (not transforms) so GSAP is free to spin them.
const RINGS = [
  { size: 340, className: "border-dashed border-[#9A3412]/35" },
  { size: 480, className: "border-[#FB923C]/20" },
  { size: 620, className: "border-dashed border-[#9A3412]/25" },
] as const;

// Fan geometry — shared by the CSS default (static/reduced-motion state) and
// the GSAP scroll timeline (clustered -> fanned).
const FAN = { x: 320, rotate: 8, yStep: 120, startX: 22, startOpacity: 0.55 };

// Reuse the shared cubic-bezier ease from lib/motion as a GSAP CustomEase.
const EASE_ID = "questifySectionEase";
const EASE_PATH = `M0,0 C${EASE_SMOOTH[0]},${EASE_SMOOTH[1]} ${EASE_SMOOTH[2]},${EASE_SMOOTH[3]} 1,1`;

/** Static, fully-fanned resting transform for a card. */
function fanTransform(side: Side, row: number) {
  const x = side === "left" ? -FAN.x : FAN.x;
  const rotate = side === "left" ? -FAN.rotate : FAN.rotate;
  const y = (row - 1) * FAN.yStep;
  return `translate(${x}px, ${y}px) rotate(${rotate}deg)`;
}

function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.Icon;
  return (
    <article className="rounded-xl border border-[#262626] bg-[#121212] px-5 py-4">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#FB923C]" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A3412]">
          {feature.eyebrow}
        </span>
      </div>
      <h3 className="mt-2 text-sm font-semibold tracking-tight text-[#FAFAFA]">
        {feature.title}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
        {feature.body}
      </p>
    </article>
  );
}

export default function ScrollFeatureSection({
  className,
}: {
  className?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    // Registered inside the effect so SSR never touches the plugins.
    gsap.registerPlugin(ScrollTrigger, CustomEase);

    const ease =
      CustomEase.get(EASE_ID) || CustomEase.create(EASE_ID, EASE_PATH);

    const mm = gsap.matchMedia();

    // Reduced motion: never pin or scrub, just leave the static layout.
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!prefersReduced) {
      mm.add("(min-width: 1024px)", () => {
        // Continuous, scroll-independent ring rotation (transform only).
        const rings = gsap.utils.toArray<HTMLElement>(".js-ring", stage);
        rings.forEach((ring, i) => {
          gsap.to(ring, {
            rotate: i % 2 === 0 ? 360 : -360,
            duration: 44 + i * 12,
            ease: "none",
            repeat: -1,
          });
        });

        // Lenis is wired up only while the desktop branch is active, and torn
        // down (with its ticker callback) when the query no longer matches.
        const lenis = new Lenis();
        lenis.on("scroll", ScrollTrigger.update);
        const tickerFn = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tickerFn);
        gsap.ticker.lagSmoothing(0);

        const cards = gsap.utils.toArray<HTMLElement>(".js-fan-card", stage);
        const leftCards = cards.filter((el) => el.dataset.side === "left");
        const rightCards = cards.filter((el) => el.dataset.side === "right");
        const avatarEl = stage.querySelector<HTMLElement>(".js-avatar");
        const glowEl = stage.querySelector<HTMLElement>(".js-glow");

        const tl = gsap.timeline({
          defaults: { ease },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=120%",
            scrub: true,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        if (avatarEl) {
          tl.fromTo(avatarEl, { scale: 1 }, { scale: 1.12, duration: 1 }, 0);
        }
        if (glowEl) {
          tl.fromTo(glowEl, { opacity: 0.45 }, { opacity: 1, duration: 1 }, 0);
        }

        const cardVars = {
          duration: 1,
          stagger: 0.05,
        } as const;

        tl.fromTo(
          leftCards,
          { x: -FAN.startX, y: 0, rotate: 0, opacity: FAN.startOpacity },
          {
            x: -FAN.x,
            y: (i: number) => (i - 1) * FAN.yStep,
            rotate: -FAN.rotate,
            opacity: 1,
            ...cardVars,
          },
          0
        ).fromTo(
          rightCards,
          { x: FAN.startX, y: 0, rotate: 0, opacity: FAN.startOpacity },
          {
            x: FAN.x,
            y: (i: number) => (i - 1) * FAN.yStep,
            rotate: FAN.rotate,
            opacity: 1,
            ...cardVars,
          },
          0
        );

        return () => {
          gsap.ticker.remove(tickerFn);
          gsap.ticker.lagSmoothing(500, 33);
          lenis.destroy();
        };
      });
    }

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={["relative w-full overflow-hidden bg-[#050505]", className]
        .filter(Boolean)
        .join(" ")}
    >
      {/* ===== Desktop: pinned, scroll-driven fan (>= 1024px) ===== */}
      <div
        ref={stageRef}
        className="relative hidden h-screen w-full items-center justify-center lg:flex"
      >
        <div
          aria-hidden="true"
          className="js-glow pointer-events-none absolute left-1/2 top-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45"
          style={{ background: GLOW }}
        />

        {RINGS.map((ring) => (
          <span
            key={ring.size}
            aria-hidden="true"
            className={[
              "js-ring pointer-events-none absolute left-1/2 top-1/2 rounded-full border",
              ring.className,
            ].join(" ")}
            style={{
              width: ring.size,
              height: ring.size,
              marginLeft: -ring.size / 2,
              marginTop: -ring.size / 2,
            }}
          />
        ))}

        <div className="js-avatar relative z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={AVATAR}
            alt="TFI hero avatar"
            className="h-52 w-52 object-contain drop-shadow-[0_20px_45px_rgba(0,0,0,0.65)] lg:h-64 lg:w-64"
          />
        </div>

        <div className="pointer-events-none absolute inset-0">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="absolute left-1/2 top-1/2 w-64 -translate-x-1/2 -translate-y-1/2"
            >
              <div
                className="js-fan-card"
                data-side={feature.side}
                style={{
                  transform: fanTransform(feature.side, feature.row),
                  opacity: 1,
                }}
              >
                <FeatureCard feature={feature} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ===== Mobile / tablet: static stack, no ScrollTrigger (< 1024px) ===== */}
      <div className="relative flex flex-col items-center gap-10 px-6 pb-24 pt-28 lg:hidden">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: GLOW }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={AVATAR}
            alt="TFI hero avatar"
            className="relative z-10 h-40 w-40 object-contain drop-shadow-[0_16px_36px_rgba(0,0,0,0.6)] sm:h-48 sm:w-48"
          />
        </div>

        <div className="grid w-full max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  );
}
