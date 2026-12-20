import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  normalizeRoomCode,
  type QuizQuestion,
} from "@/lib/rooms";

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);

  try {
    const supabase = getSupabaseAdmin();

    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id, host_id, status, questions")
      .eq("code", code)
      .maybeSingle<{
        id: string;
        host_id: string;
        status: string;
        questions: QuizQuestion[] | null;
      }>();

    if (roomError || !room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    if (room.host_id !== userId) {
      return NextResponse.json(
        { error: "Only the host can start the game." },
        { status: 403 }
      );
    }

    if (room.status !== "waiting") {
      return NextResponse.json(
        { error: "This game has already started." },
        { status: 400 }
      );
    }

    const { count, error: countError } = await supabase
      .from("room_players")
      .select("id", { count: "exact", head: true })
      .eq("room_id", room.id);

    if (countError) {
      console.error("POST /api/rooms/[code]/start count error:", countError);
      return NextResponse.json(
        { error: "Failed to verify players." },
        { status: 500 }
      );
    }

    const playerCount = count ?? 0;
    if (playerCount < MIN_PLAYERS) {
      return NextResponse.json(
        { error: `You need at least ${MIN_PLAYERS} players to start.` },
        { status: 400 }
      );
    }
    if (playerCount > MAX_PLAYERS) {
      return NextResponse.json(
        { error: `A room can host at most ${MAX_PLAYERS} players.` },
        { status: 400 }
      );
    }

    const questions = Array.isArray(room.questions) ? room.questions : [];
    const { error: updateError } = await supabase
      .from("rooms")
      .update({ status: "active", questions: shuffled(questions) })
      .eq("id", room.id);

    if (updateError) {
      console.error("POST /api/rooms/[code]/start update error:", updateError);
      return NextResponse.json(
        { error: "Failed to start the game." },
        { status: 500 }
      );
    }

    return NextResponse.json({ status: "active" });
  } catch (err) {
    console.error("POST /api/rooms/[code]/start error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
