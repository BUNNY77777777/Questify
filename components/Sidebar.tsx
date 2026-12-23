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
import { SPRING_CRISP, TAP_PRESS } from "@/lib/motion";
import {
  IconBarChart,
  IconCalendar,
  IconClipboardCheck,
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
        "relative flex shrink-0 items-center gap-3 rounded-none px-4 py-2.5 whitespace-nowrap transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
        active ? "text-[#F5F5F0]" : "text-[#A3A3A3] hover:text-[#F5F5F0]",
      ].join(" ")}
    >
      {active ? (
        <motion.span
          layoutId="sidebar-active-rail"
          transition={SPRING_CRISP}
          className="absolute left-0 top-1/2 h-[18px] w-[2px] -translate-y-1/2 bg-[#EA580C] will-change-transform"
        />
      ) : null}

      <Icon
        className={`relative z-10 h-[15px] w-[15px] shrink-0 transition-colors duration-200 ${
          active ? "text-[#EA580C]" : "text-[#7A7A7A]"
        }`}
      />
      <span className="furniture relative z-10">{label}</span>
      {typeof badge === "number" && badge > 0 ? (
        <span className="relative z-10 ml-auto inline-flex min-w-[1.35rem] items-center justify-center rounded-none bg-[#EA580C] px-1.5 py-[3px] text-[10px] font-bold leading-none tabular-nums text-[#050505]">
          {badge}
        </span>
      ) : null}

      {!active ? (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ scaleX: hovered ? 1 : 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-y-0 left-0 w-[2px] origin-top bg-[#EA580C]/40 will-change-transform"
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
    <aside className="flex w-full shrink-0 flex-col border-b border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] md:min-h-screen md:w-64 md:border-r md:border-b-0">
      <div className="border-b border-[rgba(245,245,240,0.14)] px-6 py-6">
        <Link
          href="/dashboard"
          prefetch={true}
          onClick={() => setPendingHref("/dashboard")}
          className="font-display text-xl font-medium tracking-[0.14em] text-[#F5F5F0] transition-colors hover:text-[#A3A3A3]"
        >
          {WORDMARK}
          <span className="text-[#EA580C]">.</span>
        </Link>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 py-3 md:flex-col md:gap-0.5 md:overflow-visible md:px-3">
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

      <div className="mt-auto hidden border-t border-[rgba(245,245,240,0.14)] p-4 md:block">
        <MotionLink
          href="/quizzes"
          prefetch={true}
          style={{ x: ctaX, y: ctaY }}
          whileTap={TAP_PRESS}
          onClick={() => setPendingHref("/quizzes")}
          onPointerMove={onCtaMove}
          onPointerLeave={onCtaLeave}
          className="flex w-full items-center justify-center gap-2 rounded-none bg-[#EA580C] px-4 py-3 text-[#050505] transition-colors hover:bg-[#F97316]"
        >
          <span className="furniture font-bold text-[#050505]">Start Quest</span>
          <span aria-hidden="true" className="text-[13px] leading-none">
            &rarr;
          </span>
        </MotionLink>
      </div>
    </aside>
  );
}
