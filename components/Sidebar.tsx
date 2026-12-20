"use client";

import {
  useEffect,
  useState,
  type ComponentType,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { APP_NAME } from "@/lib/config";
import { EASE_SMOOTH, SPRING_CRISP, TAP_PRESS } from "@/lib/motion";
import {
  IconBarChart,
  IconCalendar,
  IconChevronRight,
  IconClipboardCheck,
  IconCrown,
  IconGift,
  IconHome,
  IconRefresh,
  IconSettings,
  IconTrophy,
  IconUser,
} from "@/components/icons";

const MotionLink = motion.create(Link);

const MAGNET_MAX = 4;
const MAGNET_PULL = 0.18;

function clampMagnet(value: number) {
  return Math.max(-MAGNET_MAX, Math.min(MAGNET_MAX, value));
}

/**
 * Pointer magnetic pull. Tracks the cursor via motion values, springs them and
 * clamps the travel to +/-4px. Skipped entirely when the OS requests reduced
 * motion.
 */
function useMagnetic() {
  const reduceMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, SPRING_CRISP);
  const springY = useSpring(rawY, SPRING_CRISP);
  const x = useTransform(springX, clampMagnet);
  const y = useTransform(springY, clampMagnet);

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    rawX.set((event.clientX - (rect.left + rect.width / 2)) * MAGNET_PULL);
    rawY.set((event.clientY - (rect.top + rect.height / 2)) * MAGNET_PULL);
  }

  function onPointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return { x, y, onPointerMove, onPointerLeave };
}

interface NavItem {
  label: string;
  href: string;
  badge?: number;
  Icon: ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard", Icon: IconHome },
  { label: "Quizzes", href: "/quizzes", Icon: IconClipboardCheck },
  { label: "Boss Battles", href: "/boss-battles", Icon: IconTrophy },
  { label: "30-Day Mystery", href: "/mystery-quest", Icon: IconCalendar },
  { label: "Comeback Quest", href: "/comeback-quest", Icon: IconRefresh },
  { label: "Leaderboard", href: "/leaderboard", Icon: IconBarChart },
  { label: "Rewards", href: "/rewards", Icon: IconGift },
  { label: "Profile", href: "/profile", Icon: IconUser },
  { label: "Settings", href: "/settings", Icon: IconSettings },
];

const WORDMARK = APP_NAME.toUpperCase();

function NavLink({
  label,
  href,
  badge,
  Icon,
  active,
  onSelect,
}: NavItem & { active: boolean; onSelect: (href: string) => void }) {
  const [hovered, setHovered] = useState(false);
  const { x, y, onPointerMove, onPointerLeave } = useMagnetic();

  return (
    <MotionLink
      href={href}
      prefetch={true}
      aria-current={active ? "page" : undefined}
      style={{ x, y }}
      whileTap={TAP_PRESS}
      onClick={() => onSelect(href)}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        setHovered(false);
        onPointerLeave();
      }}
      className={[
        "relative flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-[color,background-color,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
        active
          ? "text-[#F4F4F5]"
          : "text-[#A1A1AA] hover:bg-[#0D0D0D] hover:text-[#F4F4F5]",
      ].join(" ")}
    >
      {active ? (
        <motion.span
          layoutId="sidebar-active"
          transition={SPRING_CRISP}
          className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#5C111B] to-transparent will-change-transform"
        />
      ) : null}

      <Icon
        className={`relative z-10 h-[18px] w-[18px] shrink-0 transition-colors duration-150 ${active ? "text-[#F4F4F5]" : "text-[#8A8A90]"}`}
      />
      <span className="relative z-10">{label}</span>
      {typeof badge === "number" && badge > 0 ? (
        <span className="relative z-10 ml-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#C8323F] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#F4F4F5]">
          {badge}
        </span>
      ) : null}

      {!active ? (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ scaleX: hovered ? 1 : 0 }}
          transition={{ duration: 0.16, ease: EASE_SMOOTH }}
          className="pointer-events-none absolute inset-x-3.5 bottom-1 h-px origin-left bg-[#8F2432] will-change-transform"
        />
      ) : null}
    </MotionLink>
  );
}

export default function Sidebar({
  comebackCount = 0,
}: {
  comebackCount?: number;
}) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const {
    x: ctaX,
    y: ctaY,
    onPointerMove: onCtaMove,
    onPointerLeave: onCtaLeave,
  } = useMagnetic();

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  function isActive(href: string) {
    if (pendingHref) return pendingHref === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-[#2A2A2A] bg-[#161616] md:min-h-screen md:w-64 md:border-r md:border-b-0">
      <div className="flex items-center px-6 py-6">
        <Link
          href="/dashboard"
          prefetch={true}
          onClick={() => setPendingHref("/dashboard")}
          className="font-wordmark text-lg font-extrabold tracking-[0.18em] text-[#F4F4F5] transition-colors hover:text-[#A1A1AA]"
        >
          <span className="text-[#C8323F]">Q</span>
          {WORDMARK.slice(1)}
        </Link>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:gap-1.5 md:overflow-visible md:px-4 md:pb-0">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.href}
            {...item}
            badge={
              item.href === "/comeback-quest" && comebackCount > 0
                ? comebackCount
                : item.badge
            }
            active={isActive(item.href)}
            onSelect={setPendingHref}
          />
        ))}
      </nav>

      <div className="mt-auto hidden p-4 md:block">
        <div className="rounded-xl border border-[#35290F] bg-[#111111] px-4 py-6 text-center">
          <IconCrown className="mx-auto h-9 w-9 text-[#E0A82E] drop-shadow-[0_0_12px_rgba(224,168,46,0.35)]" />
          <p className="mt-3 text-sm font-semibold leading-snug text-[#F4F4F5]">
            Unlock exclusive rewards!
          </p>
          <MotionLink
            href="/rewards"
            prefetch={true}
            style={{ x: ctaX, y: ctaY }}
            whileTap={TAP_PRESS}
            onClick={() => setPendingHref("/rewards")}
            onPointerMove={onCtaMove}
            onPointerLeave={onCtaLeave}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#E0A82E] px-4 py-2.5 text-sm font-semibold text-[#1A1200] transition-colors hover:bg-[#F0BC45]"
          >
            View Rewards
            <IconChevronRight className="h-4 w-4" />
          </MotionLink>
        </div>
      </div>
    </aside>
  );
}
