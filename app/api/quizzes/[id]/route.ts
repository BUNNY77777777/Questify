import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PipelineQuestion, QuizMeta } from "@/lib/ai/pipeline";
import type { RagSource } from "@/lib/ai/rag";

// Fetch a previously generated quiz so it can be replayed / resumed.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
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
        meta: QuizMeta | null;
      }>();

    if (error) {
      console.error("GET /api/quizzes/[id] error:", error);
      return NextResponse.json({ error: "Failed to load the quiz." }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const questions = Array.isArray(data.questions) ? data.questions : [];

    return NextResponse.json({
      id: data.id,
      topic: data.topic,
      difficulty: data.difficulty,
      count: questions.length,
      questions: questions.map((question) => ({
        question: question.question,
        options: question.options,
      })),
      sources: data.sources ?? [],
      meta: data.meta,
    });
  } catch (err) {
    console.error("GET /api/quizzes/[id] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
