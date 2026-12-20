import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PipelineQuestion, QuizMeta } from "@/lib/ai/pipeline";

// A quiz counts as a "comeback" when the player's best run across the quiz
// (and any regenerated comeback quizzes derived from it) fell below this
// accuracy. Retaking or passing a regenerated quiz clears the entire chain.
export const COMEBACK_ACCURACY_THRESHOLD = 0.7;

const MAX_ATTEMPTS_SCANNED = 500;
const MAX_AVOID_QUESTIONS = 20;

export interface ComebackItem {
  /** Latest quiz id in the chain (used when regenerating again). */
  id: string;
  /** Original quiz id linking regenerated attempts together. */
  rootQuizId: string;
  topic: string;
  difficulty: string;
  bestScore: number;
  bestTotal: number;
  attempts: number;
  /** Previous question texts collected across the chain for avoidQuestions. */
  previousQuestions: string[];
}

interface AttemptRow {
  quiz_id: string;
  score: number;
  total: number;
}

interface QuizRow {
  id: string;
  topic: string;
  difficulty: string;
  questions: PipelineQuestion[] | null;
  meta: Partial<QuizMeta> | null;
  created_at: string;
}

function resolveRootId(
  quizId: string,
  quizMap: Map<string, QuizRow>
): string {
  let currentId = quizId;
  const visited = new Set<string>();

  for (let depth = 0; depth < 20; depth += 1) {
    if (visited.has(currentId)) break;
    visited.add(currentId);

    const row = quizMap.get(currentId);
    const meta = row?.meta;
    if (meta && typeof meta.comebackRootId === "string" && meta.comebackRootId) {
      return meta.comebackRootId;
    }
    if (
      meta &&
      typeof meta.regeneratedFrom === "string" &&
      meta.regeneratedFrom
    ) {
      currentId = meta.regeneratedFrom;
      continue;
    }
    break;
  }

  return currentId;
}

export async function getComebackQuests(userId: string): Promise<ComebackItem[]> {
  try {
    const supabase = getSupabaseAdmin();

    const { data: attempts, error: attemptsError } = await supabase
      .from("quiz_attempts")
      .select("quiz_id, score, total")
      .eq("clerk_user_id", userId)
      .order("created_at", { ascending: false })
      .limit(MAX_ATTEMPTS_SCANNED);

    if (attemptsError) {
      console.error("getComebackQuests attempts error:", attemptsError);
      return [];
    }

    const attemptRows = (attempts as AttemptRow[]) ?? [];
    if (attemptRows.length === 0) return [];

    const quizIds = Array.from(
      new Set(
        attemptRows
          .map((row) => row?.quiz_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      )
    );
    if (quizIds.length === 0) return [];

    const { data: quizzes, error: quizzesError } = await supabase
      .from("quizzes")
      .select("id, topic, difficulty, questions, meta, created_at")
      .eq("clerk_user_id", userId)
      .in("id", quizIds);

    if (quizzesError) {
      console.error("getComebackQuests quizzes error:", quizzesError);
      return [];
    }

    const quizMap = new Map<string, QuizRow>();
    for (const row of (quizzes as QuizRow[]) ?? []) {
      if (row?.id) quizMap.set(row.id, row);
    }

    interface ChainState {
      rootQuizId: string;
      latestQuiz: QuizRow;
      bestScore: number;
      bestTotal: number;
      attempts: number;
      quizzesInChain: QuizRow[];
    }

    const chains = new Map<string, ChainState>();

    for (const attempt of attemptRows) {
      if (!attempt?.quiz_id) continue;
      const quiz = quizMap.get(attempt.quiz_id);
      if (!quiz) continue;

      const rootId = resolveRootId(quiz.id, quizMap);
      const total = Math.max(1, attempt.total ?? 0);
      const score = Math.max(0, attempt.score ?? 0);

      const existing = chains.get(rootId);
      if (!existing) {
        chains.set(rootId, {
          rootQuizId: rootId,
          latestQuiz: quiz,
          bestScore: score,
          bestTotal: total,
          attempts: 1,
          quizzesInChain: [quiz],
        });
        continue;
      }

      existing.attempts += 1;
      if (score / total > existing.bestScore / existing.bestTotal) {
        existing.bestScore = score;
        existing.bestTotal = total;
      }
      if (
        new Date(quiz.created_at).getTime() >
        new Date(existing.latestQuiz.created_at).getTime()
      ) {
        existing.latestQuiz = quiz;
      }
      if (!existing.quizzesInChain.some((q) => q.id === quiz.id)) {
        existing.quizzesInChain.push(quiz);
      }
    }

    const pending: ComebackItem[] = [];
    for (const chain of chains.values()) {
      if (chain.bestScore / chain.bestTotal >= COMEBACK_ACCURACY_THRESHOLD) {
        continue;
      }

      const sortedQuizzes = [...chain.quizzesInChain].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      const seenQuestions = new Set<string>();
      const previousQuestions: string[] = [];

      for (const quiz of sortedQuizzes) {
        const list = Array.isArray(quiz.questions) ? quiz.questions : [];
        for (const q of list) {
          const text = typeof q?.question === "string" ? q.question.trim() : "";
          if (!text) continue;
          const key = text.toLowerCase();
          if (seenQuestions.has(key)) continue;
          seenQuestions.add(key);
          previousQuestions.push(text);
          if (previousQuestions.length >= MAX_AVOID_QUESTIONS) break;
        }
        if (previousQuestions.length >= MAX_AVOID_QUESTIONS) break;
      }

      pending.push({
        id: chain.latestQuiz.id,
        rootQuizId: chain.rootQuizId,
        topic: chain.latestQuiz.topic,
        difficulty: chain.latestQuiz.difficulty,
        bestScore: chain.bestScore,
        bestTotal: chain.bestTotal,
        attempts: chain.attempts,
        previousQuestions,
      });
    }

    return pending.sort(
      (a, b) => a.bestScore / a.bestTotal - b.bestScore / b.bestTotal
    );
  } catch (err) {
    console.error("getComebackQuests error:", err);
    return [];
  }
}

export async function getComebackCount(userId: string): Promise<number> {
  const items = await getComebackQuests(userId);
  return items.length;
}

