import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPlayerProfile } from "@/lib/rooms-server";
import {
  clampQuestionCount,
  generateQuestions,
  generateRoomCode,
} from "@/lib/rooms";

const MAX_CODE_ATTEMPTS = 12;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { topic?: unknown; count?: unknown } = {};
  try {
    body = (await req.json()) as { topic?: unknown; count?: unknown };
  } catch {
    // Empty body is fine — we fall back to defaults below.
  }

  const topic =
    typeof body.topic === "string" && body.topic.trim()
      ? body.topic.trim().slice(0, 60)
      : "General Knowledge";
  const count = clampQuestionCount(body.count);

  try {
    const supabase = getSupabaseAdmin();
    const questions = await generateQuestions(topic, count);

    // Find an unused 6-character code.
    let code = "";
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const candidate = generateRoomCode();
      const { data: existing } = await supabase
        .from("rooms")
        .select("id")
        .eq("code", candidate)
        .maybeSingle();
      if (!existing) {
        code = candidate;
        break;
      }
    }

    if (!code) {
      return NextResponse.json(
        { error: "Could not generate a unique room code. Please try again." },
        { status: 500 }
      );
    }

    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .insert({
        code,
        host_id: userId,
        topic,
        status: "waiting",
        questions,
      })
      .select("id, code")
      .single();

    if (roomError || !room) {
      console.error("POST /api/rooms/create room error:", roomError);
      return NextResponse.json(
        { error: "Failed to create the room." },
        { status: 500 }
      );
    }

    const { displayName, avatarUrl } = await getPlayerProfile(userId);
    const { error: playerError } = await supabase.from("room_players").insert({
      room_id: room.id,
      clerk_user_id: userId,
      display_name: displayName,
      avatar_url: avatarUrl,
    });

    if (playerError) {
      console.error("POST /api/rooms/create player error:", playerError);
      return NextResponse.json(
        { error: "Room created but joining as host failed. Please retry." },
        { status: 500 }
      );
    }

    return NextResponse.json({ code: room.code });
  } catch (err) {
    console.error("POST /api/rooms/create error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
