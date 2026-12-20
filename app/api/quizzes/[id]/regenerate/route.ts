import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { clampQuestionCount } from "@/lib/rooms";
import {
  generateQuiz,
  normalizeDifficulty,
  TopicMismatchError,
  type PipelineQuestion,
  type QuizMeta,
} from "@/lib/ai/pipeline";

// Regeneration runs the same heavyweight pipeline as a fresh quiz.
export const maxDuration = 60;

const MAX_AVOID_QUESTIONS = 20;

interface SourceQuizRow {
  id: string;
  topic: string;
  difficulty: string;
  questions: PipelineQuestion[] | null;
  meta: Partial<QuizMeta> | null;
}

function addUniqueQuestions(
  target: string[],
  seen: Set<string>,
  items: unknown[]
) {
  for (const raw of items) {
    if (typeof raw !== "string") continue;
    const text = raw.trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    target.push(text);
    if (target.length >= MAX_AVOID_QUESTIONS) return;
  }
}

// Build a brand-new quiz on the same topic as an existing one, explicitly
// forbidding questions that were already asked across the comeback chain.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  let clientAvoidQuestions: unknown[] = [];
  try {
    const body = (await req.json()) as { avoidQuestions?: unknown };
    if (Array.isArray(body?.avoidQuestions)) {
      clientAvoidQuestions = body.avoidQuestions;
    }
  } catch {
    // Empty JSON body is fine; server always derives source questions from DB.
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: source, error } = await supabase
      .from("quizzes")
      .select("id, topic, difficulty, questions, meta")
      .eq("id", id)
      .eq("clerk_user_id", userId)
      .maybeSingle<SourceQuizRow>();

    if (error || !source) {
      console.error("POST /api/quizzes/[id]/regenerate source error:", error);
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const rootId =
      typeof source.meta?.comebackRootId === "string" &&
      source.meta.comebackRootId
        ? source.meta.comebackRootId
        : source.id;

    const previous = Array.isArray(source.questions) ? source.questions : [];
    const avoidQuestions: string[] = [];
    const seen = new Set<string>();

    // Priority 1: questions from the source quiz itself.
    addUniqueQuestions(
      avoidQuestions,
      seen,
      previous.map((question) => question.question)
    );

    // Priority 2: any additional avoidQuestions supplied by the client.
    if (avoidQuestions.length < MAX_AVOID_QUESTIONS) {
      addUniqueQuestions(avoidQuestions, seen, clientAvoidQuestions);
    }

    // Priority 3: earlier quizzes belonging to the same comeback chain.
    if (avoidQuestions.length < MAX_AVOID_QUESTIONS) {
      const { data: recentQuizzes } = await supabase
        .from("quizzes")
        .select("id, questions, meta")
        .eq("clerk_user_id", userId)
        .order("created_at", { ascending: false })
        .limit(40);

      for (const row of (recentQuizzes as Partial<SourceQuizRow>[]) ?? []) {
        if (!row?.id || row.id === source.id) continue;
        const belongsToChain =
          row.id === rootId ||
          row.meta?.comebackRootId === rootId ||
          row.meta?.regeneratedFrom === source.id;
        if (!belongsToChain) continue;
        const list = Array.isArray(row.questions) ? row.questions : [];
        addUniqueQuestions(
          avoidQuestions,
          seen,
          list.map((question) => question.question)
        );
        if (avoidQuestions.length >= MAX_AVOID_QUESTIONS) break;
      }
    }

    const count = clampQuestionCount(previous.length || undefined);
    const difficulty = normalizeDifficulty(source.difficulty);

    const result = await generateQuiz(
      source.topic,
      count,
      difficulty,
      avoidQuestions
    );

    const metaWithChain: QuizMeta = {
      ...result.meta,
      regeneratedFrom: source.id,
      comebackRootId: rootId,
    };

    const { data, error: insertError } = await supabase
      .from("quizzes")
      .insert({
        clerk_user_id: userId,
        topic: source.topic,
        difficulty,
        questions: result.questions,
        sources: result.sources,
        meta: metaWithChain,
      })
      .select("id")
      .single();

    if (insertError || !data) {
      console.error("POST /api/quizzes/[id]/regenerate insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to save the regenerated quiz." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: data.id,
      topic: source.topic,
      difficulty,
      count: result.questions.length,
      // Never send the correct answers to the client while they're playing.
      questions: result.questions.map((question) => ({
        question: question.question,
        options: question.options,
      })),
      sources: result.sources,
      meta: metaWithChain,
      regeneratedFrom: source.id,
      comebackRootId: rootId,
      avoidCount: avoidQuestions.length,
    });
  } catch (err) {
    if (err instanceof TopicMismatchError) {
      console.warn("POST /api/quizzes/[id]/regenerate topic mismatch:", err.message);
      return NextResponse.json(
        { error: err.message, topic: err.topic, code: "topic_mismatch" },
        { status: 422 }
      );
    }
    console.error("POST /api/quizzes/[id]/regenerate error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}