import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  normalizeRoomCode,
  type QuizQuestion,
  type RoomStatus,
} from "@/lib/rooms";

interface RoomRow {
  id: string;
  code: string;
  host_id: string;
  topic: string;
  status: RoomStatus;
  questions: QuizQuestion[] | null;
  mvp_user_id: string | null;
}

interface PlayerRow {
  clerk_user_id: string;
  display_name: string;
  avatar_url: string | null;
  score: number;
  finished: boolean;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (code.length !== 6) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id, code, host_id, topic, status, questions, mvp_user_id")
      .eq("code", code)
      .maybeSingle<RoomRow>();

    if (roomError) {
      console.error("GET /api/rooms/[code] room error:", roomError);
      return NextResponse.json(
        { error: "Failed to load the room." },
        { status: 500 }
      );
    }

    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const { data: players, error: playersError } = await supabase
      .from("room_players")
      .select("clerk_user_id, display_name, avatar_url, score, finished")
      .eq("room_id", room.id)
      .order("joined_at", { ascending: true });

    if (playersError) {
      console.error("GET /api/rooms/[code] players error:", playersError);
      return NextResponse.json(
        { error: "Failed to load the players." },
        { status: 500 }
      );
    }

    const playerRows = (players as PlayerRow[]) ?? [];
    const rawQuestions = Array.isArray(room.questions) ? room.questions : [];

    // Never leak correct answers while a round is still in progress.
    const questions =
      room.status === "active"
        ? rawQuestions.map((question) => ({
            question: question.question,
            options: question.options,
          }))
        : room.status === "finished"
          ? rawQuestions
          : [];

    let mvp: {
      displayName: string;
      avatarUrl: string | null;
      score: number;
    } | null = null;

    if (room.status === "finished" && room.mvp_user_id) {
      const mvpPlayer = playerRows.find(
        (player) => player.clerk_user_id === room.mvp_user_id
      );
      if (mvpPlayer) {
        mvp = {
          displayName: mvpPlayer.display_name,
          avatarUrl: mvpPlayer.avatar_url,
          score: mvpPlayer.score,
        };
      }
    }

    return NextResponse.json({
      room: {
        code: room.code,
        topic: room.topic,
        status: room.status,
        isHost: room.host_id === userId,
        questionCount: rawQuestions.length,
      },
      players: playerRows.map((player) => ({
        displayName: player.display_name,
        avatarUrl: player.avatar_url,
        score: player.score,
        finished: player.finished,
        isHost: player.clerk_user_id === room.host_id,
        isYou: player.clerk_user_id === userId,
      })),
      questions,
      mvp,
    });
  } catch (err) {
    console.error("GET /api/rooms/[code] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
