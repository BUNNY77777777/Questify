import type { StreakBadge } from "@/lib/badges";
import {
  IconCrown,
  IconFlame,
  IconGem,
  IconMedal,
  IconShield,
} from "@/components/icons";

export default function BadgeEmblem({
  badge,
  unlocked,
  size = "md",
}: {
  badge: StreakBadge;
  unlocked: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const Icon =
    badge.tier === "ember"
      ? IconFlame
      : badge.tier === "vanguard"
        ? IconShield
        : badge.tier === "centurion"
          ? IconMedal
          : badge.tier === "legend"
            ? IconGem
            : IconCrown;

  const boxSize =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-16 w-16"
        : "h-12 w-12";

  const iconSize =
    size === "sm" ? "h-5 w-5" : size === "lg" ? "h-8 w-8" : "h-6 w-6";

  return (
    <span
      className={[
        "inline-flex shrink-0 items-center justify-center rounded-none border",
        boxSize,
        unlocked
          ? "border-[#EA580C] bg-[#0D0D0D] text-[#EA580C]"
          : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3]",
      ].join(" ")}
    >
      <Icon className={iconSize} />
    </span>
  );
}
