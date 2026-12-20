import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getUserStats } from "@/lib/stats-server";
import {
  computeQuizReward,
  computeStreak,
  levelFromXp,
  levelProgress,
  resolveLocalDate,
} from "@/lib/xp";
import { DIALOGUES, pickDialogue, tierForAccuracy } from "@/lib/quiz-dialogues";
import type { PipelineQuestion, QuizMeta } from "@/lib/ai/pipeline";
import type { RagSource } from "@/lib/ai/rag";

const DUPLICATE_SUBMIT_WINDOW_MS = 15_000;

interface ExistingAttemptRow {
  score: number;
  total: number;
  xp_awarded: number;
  answers: unknown;
  created_at: string;
}

function normalizeAnswers(input: unknown, length: number): number[] {
  const arr = Array.isArray(input) ? input : [];
  return Array.from({ length }, (_, index) =>
    typeof arr[index] === "number" && Number.isFinite(arr[index])
      ? Math.trunc(arr[index] as number)
      : -1
  );
}

function answersEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// Score a finished quiz, bank the XP, advance the streak and hand back the
// per-question review plus the avatar's reaction line.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  let body: { answers?: unknown; localDate?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const today = resolveLocalDate(body.localDate);

  try {
    const supabase = getSupabaseAdmin();

    const { data: quiz, error: quizError } = await supabase
      .from("quizzes")
      .select("id, topic, difficulty, questions, sources, meta")
      .eq("id", id)
      .eq("clerk_user_id", userId)
      .maybeSingle<{
        id: string;
        topic: string;
        difficulty: string;
        questions: PipelineQuestion[] | null;
        sources: RagSource[] | null;
        meta: Partial<QuizMeta> | null;
      }>();

    if (quizError || !quiz) {
      console.error("POST /api/quizzes/[id]/submit quiz error:", quizError);
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
    const total = questions.length;
    if (total === 0) {
      return NextResponse.json(
        { error: "Quiz has no questions to score." },
        { status: 400 }
      );
    }

    const submittedAnswers = normalizeAnswers(body.answers, total);

    // Guard against duplicate XP/scores:
    //  1) A regenerated comeback quiz can only be scored once per generated ID.
    //  2) Any rapid double-submit with identical answers returns the saved run.
    const isComebackQuiz = Boolean(
      quiz.meta?.regeneratedFrom || quiz.meta?.comebackRootId
    );
    const { data: latestAttempt } = await supabase
      .from("quiz_attempts")
      .select("score, total, xp_awarded, answers, created_at")
      .eq("quiz_id", quiz.id)
      .eq("clerk_user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<ExistingAttemptRow>();

    if (latestAttempt) {
      const existingAnswers = normalizeAnswers(latestAttempt.answers, total);
      const elapsedMs = Date.now() - new Date(latestAttempt.created_at).getTime();
      const isRapidDuplicate =
        Number.isFinite(elapsedMs) &&
        elapsedMs >= 0 &&
        elapsedMs <= DUPLICATE_SUBMIT_WINDOW_MS &&
        answersEqual(existingAnswers, submittedAnswers);

      if (isComebackQuiz || isRapidDuplicate) {
        const stats = await getUserStats(userId);
        const review = questions.map((question, index) => {
          const yourAnswer = existingAnswers[index];
          return {
            index,
            question: question.question,
            options: question.options,
            correctIndex: question.correctIndex,
            explanation:
              typeof question.explanation === "string" ? question.explanation : "",
            yourAnswer,
            correct: yourAnswer === question.correctIndex,
          };
        });
        const reward = computeQuizReward(
          latestAttempt.score,
          Math.max(1, latestAttempt.total)
        );
        const tier = tierForAccuracy(reward.accuracy, reward.score);
        const dialogue = pickDialogue(tier, Date.now());

        return NextResponse.json({
          score: reward.score,
          total: reward.total,
          accuracy: reward.accuracy,
          xpAwarded: 0,
          totalXp: stats.xp,
          level: stats.level,
          levelProgress: levelProgress(stats.xp),
          streak: stats.streak,
          longestStreak: stats.longestStreak,
          perfect: reward.perfect,
          tier,
          dialogue,
          dialogueLabel: DIALOGUES[tier].label,
          meta: quiz.meta,
          sources: quiz.sources ?? [],
          review,
          alreadySubmitted: true,
        });
      }
    }

    let score = 0;
    const review = questions.map((question, index) => {
      const yourAnswer = submittedAnswers[index];
      const correct = yourAnswer === question.correctIndex;
      if (correct) score += 1;
      return {
        index,
        question: question.question,
        options: question.options,
        correctIndex: question.correctIndex,
        explanation:
          typeof question.explanation === "string" ? question.explanation : "",
        yourAnswer,
        correct,
      };
    });

    const reward = computeQuizReward(score, total);

    // Merge this attempt into the player's aggregate progress.
    const stats = await getUserStats(userId);
    const streakResult = computeStreak(stats.streak, stats.lastPlayedDate, today);
    const newXp = stats.xp + reward.xpAwarded;
    const newLevel = levelFromXp(newXp);
    const newStreak = streakResult.streak;
    const newLongest = Math.max(stats.longestStreak, newStreak);

    const { error: statsError } = await supabase.from("user_stats").upsert(
      {
        clerk_user_id: userId,
        xp: newXp,
        level: newLevel,
        streak: newStreak,
        longest_streak: newLongest,
        last_played_date: today,
        total_quizzes: stats.totalQuizzes + 1,
        total_correct: stats.totalCorrect + reward.score,
        total_questions: stats.totalQuestions + reward.total,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "clerk_user_id" }
    );

    if (statsError) {
      // The attempt still counts; surface the problem to the server logs only.
      console.error("POST /api/quizzes/[id]/submit stats error:", statsError);
    }

    const { error: attemptError } = await supabase.from("quiz_attempts").insert({
      quiz_id: quiz.id,
      clerk_user_id: userId,
      score: reward.score,
      total: reward.total,
      xp_awarded: reward.xpAwarded,
      answers: submittedAnswers,
    });

    if (attemptError) {
      console.error("POST /api/quizzes/[id]/submit attempt error:", attemptError);
    }

    const tier = tierForAccuracy(reward.accuracy, reward.score);
    const dialogue = pickDialogue(tier, Date.now());

    return NextResponse.json({
      score: reward.score,
      total: reward.total,
      accuracy: reward.accuracy,
      xpAwarded: reward.xpAwarded,
      totalXp: newXp,
      level: newLevel,
      levelProgress: levelProgress(newXp),
      streak: newStreak,
      longestStreak: newLongest,
      perfect: reward.perfect,
      tier,
      dialogue,
      dialogueLabel: DIALOGUES[tier].label,
      meta: quiz.meta,
      sources: quiz.sources ?? [],
      review,
    });
  } catch (err) {
    console.error("POST /api/quizzes/[id]/submit error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}