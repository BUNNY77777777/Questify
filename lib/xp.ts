// XP, level and streak maths — the single source of truth shared by the API
// routes and the UI so numbers never drift apart.

export const XP_PER_CORRECT = 10;
export const PERFECT_BONUS = 50;
export const LEVEL_XP = 300;

export interface QuizReward {
  score: number;
  total: number;
  /** 0..1 */
  accuracy: number;
  xpAwarded: number;
  perfect: boolean;
}

export function computeQuizReward(score: number, total: number): QuizReward {
  const safeTotal = Math.max(1, total);
  const safeScore = Math.max(0, Math.min(score, safeTotal));
  const perfect = safeScore === safeTotal && safeTotal > 0;
  return {
    score: safeScore,
    total: safeTotal,
    accuracy: safeScore / safeTotal,
    xpAwarded: safeScore * XP_PER_CORRECT + (perfect ? PERFECT_BONUS : 0),
    perfect,
  };
}

export function levelFromXp(xp: number): number {
  return Math.max(0, Math.floor(Math.max(0, xp) / LEVEL_XP));
}

export interface LevelProgress {
  level: number;
  intoLevel: number;
  needed: number;
  percent: number;
}

export function levelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, xp);
  const intoLevel = safeXp % LEVEL_XP;
  return {
    level: levelFromXp(safeXp),
    intoLevel,
    needed: LEVEL_XP,
    percent: Math.round((intoLevel / LEVEL_XP) * 100),
  };
}

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export function shiftDate(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// The client sends its own local date so streaks follow the player's midnight,
// not the server's timezone. Anything malformed falls back to UTC.
export function resolveLocalDate(input: unknown): string {
  if (typeof input === "string" && DATE_PATTERN.test(input.trim())) {
    return input.trim();
  }
  return new Date().toISOString().slice(0, 10);
}

export interface StreakResult {
  streak: number;
  isNewDay: boolean;
}

export function computeStreak(
  currentStreak: number,
  lastPlayedDate: string | null,
  today: string
): StreakResult {
  if (!lastPlayedDate) return { streak: 1, isNewDay: true };
  if (lastPlayedDate === today) {
    return { streak: Math.max(1, currentStreak), isNewDay: false };
  }
  if (lastPlayedDate === shiftDate(today, -1)) {
    return { streak: Math.max(0, currentStreak) + 1, isNewDay: true };
  }
  return { streak: 1, isNewDay: true };
}
