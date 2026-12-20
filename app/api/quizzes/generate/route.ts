import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { clampQuestionCount } from "@/lib/rooms";
import {
  generateQuiz,
  normalizeDifficulty,
  TopicMismatchError,
} from "@/lib/ai/pipeline";

// The 7-stage AI pipeline (RAG + LLM + embeddings + similarity + NLI + eval)
// can take a while, so allow the route a generous budget.
export const maxDuration = 60;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { topic?: unknown; count?: unknown; difficulty?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    // Empty body is fine — defaults below apply.
  }

  const topic =
    typeof body.topic === "string" && body.topic.trim()
      ? body.topic.trim().slice(0, 80)
      : "General Knowledge";
  const count = clampQuestionCount(body.count);
  const difficulty = normalizeDifficulty(body.difficulty);

  try {
    const result = await generateQuiz(topic, count, difficulty);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("quizzes")
      .insert({
        clerk_user_id: userId,
        topic,
        difficulty,
        questions: result.questions,
        sources: result.sources,
        meta: result.meta,
      })
      .select("id")
      .single();

    if (error || !data) {
      console.error("POST /api/quizzes/generate insert error:", error);
      return NextResponse.json(
        { error: "Failed to save the generated quiz." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: data.id,
      topic,
      difficulty,
      count: result.questions.length,
      // Never send the correct answers to the client while they're playing.
      questions: result.questions.map((question) => ({
        question: question.question,
        options: question.options,
      })),
      sources: result.sources,
      meta: result.meta,
    });
  } catch (err) {
    if (err instanceof TopicMismatchError) {
      // The pipeline refused to pad the quiz with off-topic questions.
      console.warn("POST /api/quizzes/generate topic mismatch:", err.message);
      return NextResponse.json(
        { error: err.message, topic: err.topic, code: "topic_mismatch" },
        { status: 422 }
      );
    }
    console.error("POST /api/quizzes/generate error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
