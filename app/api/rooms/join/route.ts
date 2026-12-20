import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPlayerProfile } from "@/lib/rooms-server";
import { MAX_PLAYERS, normalizeRoomCode } from "@/lib/rooms";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { code?: unknown };
  try {
    body = (await req.json()) as { code?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const code = normalizeRoomCode(
    typeof body.code === "string" ? body.code : ""
  );
  if (code.length !== 6) {
    return NextResponse.json(
      { error: "Please enter a valid 6-character room code." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id, status")
      .eq("code", code)
      .maybeSingle();

    if (roomError) {
      console.error("POST /api/rooms/join room error:", roomError);
      return NextResponse.json(
        { error: "Failed to look up the room." },
        { status: 500 }
      );
    }

    if (!room) {
      return NextResponse.json(
        { error: "No room found with that code." },
        { status: 404 }
      );
    }

    if (room.status !== "waiting") {
      return NextResponse.json(
        { error: "This game has already started." },
        { status: 400 }
      );
    }

    const { data: players, error: playersError } = await supabase
      .from("room_players")
      .select("clerk_user_id")
      .eq("room_id", room.id);

    if (playersError) {
      console.error("POST /api/rooms/join players error:", playersError);
      return NextResponse.json(
        { error: "Failed to load the room." },
        { status: 500 }
      );
    }

    const alreadyJoined = players?.some(
      (player) => player.clerk_user_id === userId
    );
    if (alreadyJoined) {
      return NextResponse.json({ code });
    }

    if ((players?.length ?? 0) >= MAX_PLAYERS) {
      return NextResponse.json(
        { error: `This room is full (${MAX_PLAYERS} players max).` },
        { status: 400 }
      );
    }

    const { displayName, avatarUrl } = await getPlayerProfile(userId);
    const { error: insertError } = await supabase.from("room_players").insert({
      room_id: room.id,
      clerk_user_id: userId,
      display_name: displayName,
      avatar_url: avatarUrl,
    });

    if (insertError) {
      console.error("POST /api/rooms/join insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to join the room." },
        { status: 500 }
      );
    }

    return NextResponse.json({ code });
  } catch (err) {
    console.error("POST /api/rooms/join error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    );
  }
}
