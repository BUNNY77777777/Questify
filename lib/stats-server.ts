// Server-side reader for a player's aggregate progress (XP / level / streak).
// Used by the API routes and by the server components that render the top bar
// and dashboard, so every surface reads the exact same numbers.

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { resolveLocalDate, shiftDate } from "@/lib/xp";

export interface UserStats {
  xp: number;
  level: number;
  streak: number;
  longestStreak: number;
  lastPlayedDate: string | null;
  totalQuizzes: number;
  totalCorrect: number;
  totalQuestions: number;
}

export const EMPTY_STATS: UserStats = {
  xp: 0,
  level: 0,
  streak: 0,
  longestStreak: 0,
  lastPlayedDate: null,
  totalQuizzes: 0,
  totalCorrect: 0,
  totalQuestions: 0,
};

function toInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.trunc(value)
    : fallback;
}

export async function getUserStats(userId: string): Promise<UserStats> {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("user_stats")
      .select(
        "xp, level, streak, longest_streak, last_played_date, total_quizzes, total_correct, total_questions"
      )
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (!data) return EMPTY_STATS;

    return {
      xp: toInt(data.xp),
      level: toInt(data.level),
      streak: toInt(data.streak),
      longestStreak: toInt(data.longest_streak),
      lastPlayedDate:
        typeof data.last_played_date === "string" ? data.last_played_date : null,
      totalQuizzes: toInt(data.total_quizzes),
      totalCorrect: toInt(data.total_correct),
      totalQuestions: toInt(data.total_questions),
    };
  } catch (err) {
    console.error("getUserStats error:", err);
    return EMPTY_STATS;
  }
}

export function overallAccuracy(stats: UserStats): number {
  if (stats.totalQuestions <= 0) return 0;
  return Math.round((stats.totalCorrect / stats.totalQuestions) * 100);
}

// A streak only counts while it is unbroken: if the last play was neither today
// nor yesterday, the run has lapsed and we surface zero.
export function liveStreak(stats: UserStats, today = resolveLocalDate(undefined)): number {
  if (!stats.lastPlayedDate) return 0;
  if (stats.lastPlayedDate === today) return stats.streak;
  if (stats.lastPlayedDate === shiftDate(today, -1)) return stats.streak;
  return 0;
}

// 1-based global rank by total XP (1 = highest).
export async function getUserRank(xp: number): Promise<number | null> {
  try {
    const supabase = getSupabaseAdmin();
    const { count, error } = await supabase
      .from("user_stats")
      .select("clerk_user_id", { count: "exact", head: true })
      .gt("xp", xp);

    if (error) {
      console.error("getUserRank error:", error);
      return null;
    }
    return (count ?? 0) + 1;
  } catch (err) {
    console.error("getUserRank error:", err);
    return null;
  }
}
