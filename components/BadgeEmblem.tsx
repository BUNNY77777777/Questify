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
      ? "h-10 w-10 rounded-lg"
      : size === "lg"
        ? "h-16 w-16 rounded-xl"
        : "h-12 w-12 rounded-xl";

  const iconSize =
    size === "sm" ? "h-5 w-5" : size === "lg" ? "h-8 w-8" : "h-6 w-6";

  return (
    <span
      style={
        unlocked
          ? {
              backgroundColor: badge.surface,
              borderColor: badge.border,
              color: badge.accent,
            }
          : undefined
      }
      className={[
        "inline-flex shrink-0 items-center justify-center border",
        boxSize,
        unlocked
          ? ""
          : "border-[#2A2A2A] bg-[#0D0D0D] text-[#52525B]",
      ].join(" ")}
    >
      <Icon className={iconSize} />
    </span>
  );
}

