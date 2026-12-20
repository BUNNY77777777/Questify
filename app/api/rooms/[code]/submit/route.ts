import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { normalizeRoomCode, type QuizQuestion } from "@/lib/rooms";

interface PlayerRow {
  id: string;
  clerk_user_id: string;
  score: number;
  finished: boolean;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);

  let body: { answers?: unknown };
  try {
    body = (await req.json()) as { answers?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const answers = Array.isArray(body.answers) ? body.answers : [];

  try {
    const supabase = getSupabaseAdmin();

    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id, status, questions, mvp_user_id")
      .eq("code", code)
      .maybeSingle<{
        id: string;
        status: string;
        questions: QuizQuestion[] | null;
        mvp_user_id: string | null;
      }>();

    if (roomError || !room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const { data: players, error: playersError } = await supabase
      .from("room_players")
      .select("id, clerk_user_id, score, finished")
      .eq("room_id", room.id);

    if (playersError) {
      console.error("POST /api/rooms/[code]/submit players error:", playersError);
      return NextResponse.json(
        { error: "Failed to load the players." },
        { status: 500 }
      );
    }

    const playerRows = (players as PlayerRow[]) ?? [];
    const me = playerRows.find((player) => player.clerk_user_id === userId);

    if (!me) {
      return NextResponse.json(
        { error: "You are not a player in this room." },
        { status: 403 }
      );
    }

    // Idempotent: a player only submits once.
    if (me.finished) {
      return NextResponse.json({ score: me.score, alreadySubmitted: true });
    }

    if (room.status !== "active") {
      return NextResponse.json(
        { error: "This game is not currently accepting answers." },
        { status: 400 }
      );
    }

    const questions = Array.isArray(room.questions) ? room.questions : [];
    let score = 0;
    questions.forEach((question, index) => {
      if (answers[index] === question.correctIndex) {
        score += 1;
      }
    });

    const { error: updateError } = await supabase
      .from("room_players")
      .update({ score, finished: true })
      .eq("id", me.id);

    if (updateError) {
      console.error("POST /api/rooms/[code]/submit update error:", updateError);
      return NextResponse.json(
        { error: "Failed to save your score." },
        { status: 500 }
      );
    }

    // Did everyone finish? If so, wrap the room up and crown the MVP.
    const remaining = playerRows.filter(
      (player) => !player.finished && player.id !== me.id
    );

    if (remaining.length === 0) {
      const ranked = [...playerRows]
        .map((player) =>
          player.id === me.id ? { ...player, score, finished: true } : player
        )
        .sort((a, b) => b.score - a.score);

      const mvpId = ranked[0]?.clerk_user_id ?? null;

      const { error: finishError } = await supabase
        .from("rooms")
        .update({ status: "finished", mvp_user_id: mvpId })
        .eq("id", room.id);

      if (finishError) {
        console.error("POST /api/rooms/[code]/submit finish error:", finishError);
      }
    }

    return NextResponse.json({ score });
  } catch (err) {
    console.error("POST /api/rooms/[code]/submit error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
