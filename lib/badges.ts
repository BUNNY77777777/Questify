// Streak milestone badges shared across Rewards, Profile, and Dashboard.

export interface StreakBadge {
  id: string;
  days: number;
  title: string;
  subtitle: string;
  tier: "ember" | "vanguard" | "centurion" | "legend" | "mythic";
  accent: string;
  border: string;
  surface: string;
}

export const STREAK_BADGES: StreakBadge[] = [
  {
    id: "streak-30",
    days: 30,
    title: "30-Day Ember",
    subtitle: "Complete a full 30-day quest streak.",
    tier: "ember",
    accent: "#C8323F",
    border: "#8F2432",
    surface: "#2A0A11",
  },
  {
    id: "streak-50",
    days: 50,
    title: "50-Day Vanguard",
    subtitle: "Hold your daily streak for 50 days.",
    tier: "vanguard",
    accent: "#E06A2B",
    border: "#6E3416",
    surface: "#23120A",
  },
  {
    id: "streak-100",
    days: 100,
    title: "100-Day Centurion",
    subtitle: "One hundred unbroken days of learning.",
    tier: "centurion",
    accent: "#D4D4D8",
    border: "#52525B",
    surface: "#1E1E22",
  },
  {
    id: "streak-150",
    days: 150,
    title: "150-Day Legend",
    subtitle: "Outlast the crowd with 150 straight days.",
    tier: "legend",
    accent: "#E0A82E",
    border: "#6E5215",
    surface: "#211A0A",
  },
  {
    id: "streak-300",
    days: 300,
    title: "300-Day Mythic",
    subtitle: "The pinnacle badge for 300 daily quests.",
    tier: "mythic",
    accent: "#F5C451",
    border: "#8F2432",
    surface: "#260B12",
  },
];

export interface BadgeProgress extends StreakBadge {
  unlocked: boolean;
  progressDays: number;
  daysRemaining: number;
  percent: number;
}

export function getBadgeProgressList(bestStreak: number): BadgeProgress[] {
  const safeBest = Math.max(0, Math.trunc(bestStreak));
  return STREAK_BADGES.map((badge) => {
    const unlocked = safeBest >= badge.days;
    const progressDays = Math.min(safeBest, badge.days);
    const daysRemaining = Math.max(0, badge.days - safeBest);
    const percent = Math.min(100, Math.round((progressDays / badge.days) * 100));
    return {
      ...badge,
      unlocked,
      progressDays,
      daysRemaining,
      percent,
    };
  });
}

export function getNextBadge(bestStreak: number): BadgeProgress | null {
  const list = getBadgeProgressList(bestStreak);
  return list.find((badge) => !badge.unlocked) ?? null;
}

export function getUnlockedBadgeCount(bestStreak: number): number {
  return getBadgeProgressList(bestStreak).filter((badge) => badge.unlocked).length;
}

