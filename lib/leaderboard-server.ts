import { clerkClient } from "@clerk/nextjs/server";
import { AVATAR_MAP } from "@/lib/avatars";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { liveStreak, type UserStats } from "@/lib/stats-server";

export interface LeaderboardEntry {
  rank: number;
  clerkUserId: string;
  displayName: string;
  avatarUrl: string | null;
  avatarLabel: string | null;
  xp: number;
  level: number;
  streak: number;
  longestStreak: number;
  totalQuizzes: number;
  accuracy: number;
}

interface UserRow {
  clerk_user_id: string;
  name: string | null;
  email: string | null;
  profile_picture_url: string | null;
  selected_avatar_id: string | null;
}

interface StatsRow {
  clerk_user_id: string;
  xp: number | null;
  level: number | null;
  streak: number | null;
  longest_streak: number | null;
  last_played_date: string | null;
  total_quizzes: number | null;
  total_correct: number | null;
  total_questions: number | null;
}

function toInt(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.trunc(value)
    : fallback;
}

function nameFromEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const local = email.split("@")[0]?.trim();
  if (!local) return null;
  return local.slice(0, 40);
}

// Collects every user who has logged into Questify (merging Clerk + Supabase
// `users` + `user_stats`) and ranks them by XP descending so even newly logged
// in users appear with their chosen TFI avatar or profile photo.
export async function getLeaderboard(limit?: number): Promise<LeaderboardEntry[]> {
  const userRows = new Map<string, UserRow>();
  const statsRows = new Map<string, StatsRow>();
  const clerkInfo = new Map<
    string,
    { name: string | null; email: string | null; imageUrl: string | null }
  >();

  try {
    const supabase = getSupabaseAdmin();
    const [usersRes, statsRes] = await Promise.all([
      supabase
        .from("users")
        .select(
          "clerk_user_id, name, email, profile_picture_url, selected_avatar_id"
        ),
      supabase
        .from("user_stats")
        .select(
          "clerk_user_id, xp, level, streak, longest_streak, last_played_date, total_quizzes, total_correct, total_questions"
        ),
    ]);

    if (usersRes.error) {
      console.error("getLeaderboard users error:", usersRes.error);
    } else {
      for (const row of (usersRes.data as UserRow[]) ?? []) {
        if (row?.clerk_user_id) userRows.set(row.clerk_user_id, row);
      }
    }

    if (statsRes.error) {
      console.error("getLeaderboard stats error:", statsRes.error);
    } else {
      for (const row of (statsRes.data as StatsRow[]) ?? []) {
        if (row?.clerk_user_id) statsRows.set(row.clerk_user_id, row);
      }
    }
  } catch (err) {
    console.error("getLeaderboard Supabase error:", err);
  }

  try {
    const client = await clerkClient();
    const { data: clerkUsers } = await client.users.getUserList({ limit: 100 });
    for (const clerkUser of clerkUsers ?? []) {
      const fullName = [clerkUser.firstName, clerkUser.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();
      const email =
        clerkUser.primaryEmailAddress?.emailAddress ??
        clerkUser.emailAddresses?.[0]?.emailAddress ??
        null;
      clerkInfo.set(clerkUser.id, {
        name: fullName || clerkUser.username || null,
        email,
        imageUrl: clerkUser.imageUrl ?? null,
      });
    }
  } catch (err) {
    // Graceful fallback: Supabase rows still render even if Clerk API is unavailable.
    console.error("getLeaderboard Clerk error:", err);
  }

  const allUserIds = new Set<string>([
    ...userRows.keys(),
    ...statsRows.keys(),
    ...clerkInfo.keys(),
  ]);

  const entries: Omit<LeaderboardEntry, "rank">[] = [];

  for (const clerkUserId of allUserIds) {
    const dbUser = userRows.get(clerkUserId);
    const dbStats = statsRows.get(clerkUserId);
    const clerkUser = clerkInfo.get(clerkUserId);

    const displayName =
      dbUser?.name?.trim() ||
      clerkUser?.name?.trim() ||
      nameFromEmail(dbUser?.email) ||
      nameFromEmail(clerkUser?.email) ||
      "Adventurer";

    const selectedAvatarId = dbUser?.selected_avatar_id ?? null;
    const avatarOption = selectedAvatarId ? AVATAR_MAP[selectedAvatarId] : null;
    const characterUrl = selectedAvatarId
      ? avatarOption?.imageUrl ?? `/avatars/${selectedAvatarId}.png`
      : null;

    const avatarUrl =
      characterUrl || dbUser?.profile_picture_url || clerkUser?.imageUrl || null;

    const totalCorrect = toInt(dbStats?.total_correct);
    const totalQuestions = toInt(dbStats?.total_questions);
    const accuracy =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const statsObj: UserStats = {
      xp: toInt(dbStats?.xp),
      level: toInt(dbStats?.level),
      streak: toInt(dbStats?.streak),
      longestStreak: toInt(dbStats?.longest_streak),
      lastPlayedDate:
        typeof dbStats?.last_played_date === "string"
          ? dbStats.last_played_date
          : null,
      totalQuizzes: toInt(dbStats?.total_quizzes),
      totalCorrect,
      totalQuestions,
    };

    entries.push({
      clerkUserId,
      displayName,
      avatarUrl,
      avatarLabel: avatarOption?.label ?? null,
      xp: statsObj.xp,
      level: statsObj.level,
      streak: liveStreak(statsObj),
      longestStreak: statsObj.longestStreak,
      totalQuizzes: statsObj.totalQuizzes,
      accuracy,
    });
  }

  entries.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.level !== a.level) return b.level - a.level;
    if (b.streak !== a.streak) return b.streak - a.streak;
    if (b.totalQuizzes !== a.totalQuizzes) return b.totalQuizzes - a.totalQuizzes;
    return a.displayName.localeCompare(b.displayName);
  });

  const ranked = entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  if (typeof limit === "number" && limit > 0) {
    return ranked.slice(0, limit);
  }
  return ranked;
}

