import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import QuizStudio from "@/components/QuizStudio";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPlayerProfile } from "@/lib/rooms-server";
import { getUserStats, liveStreak } from "@/lib/stats-server";

// Stats change on every attempt, so always read them fresh.
export const dynamic = "force-dynamic";

interface QuizRow {
  id: string;
  topic: string;
  difficulty: string;
  created_at: string;
}

export default async function QuizzesPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const [profile, stats] = await Promise.all([
    // The post-quiz reaction must show the chosen TFI avatar, not the photo.
    getPlayerProfile(userId, "character"),
    getUserStats(userId),
  ]);

  let recent: QuizRow[] = [];
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("quizzes")
      .select("id, topic, difficulty, created_at")
      .eq("clerk_user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);
    recent = (data as QuizRow[]) ?? [];
  } catch {
    // Recent quizzes are a nicety — the studio still works without them.
  }

  return (
    <QuizStudio
      displayName={profile.displayName}
      avatarUrl={profile.avatarUrl}
      stats={{
        xp: stats.xp,
        level: stats.level,
        streak: liveStreak(stats),
        totalQuizzes: stats.totalQuizzes,
        totalCorrect: stats.totalCorrect,
        totalQuestions: stats.totalQuestions,
      }}
      recent={recent}
    />
  );
}
