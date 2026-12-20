import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { AVATAR_MAP } from "@/lib/avatars";
import {
  AVATAR_LOCK_WINDOW_DAYS,
  computeAvatarLockStatus,
} from "@/lib/avatar-lock";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("users")
      .select("selected_avatar_id, avatar_confirmed_at, avatar_locked")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("GET /api/avatar Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to load avatar status." },
        { status: 500 }
      );
    }

    const lockStatus = computeAvatarLockStatus(
      data?.avatar_confirmed_at,
      data?.avatar_locked
    );

    if (lockStatus.shouldPersistLock) {
      const { error: lockError } = await supabase
        .from("users")
        .update({ avatar_locked: true, updated_at: new Date().toISOString() })
        .eq("clerk_user_id", userId);

      if (lockError) {
        console.error("GET /api/avatar auto-lock update error:", lockError);
      }
    }

    return NextResponse.json({
      selectedAvatarId: data?.selected_avatar_id ?? null,
      avatarConfirmedAt: data?.avatar_confirmed_at ?? null,
      avatarLocked: lockStatus.avatarLocked,
      daysRemaining: lockStatus.daysRemaining,
    });
  } catch (err) {
    console.error("GET /api/avatar error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Database configuration error.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { avatarId?: unknown };
  try {
    body = (await req.json()) as { avatarId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const avatarId =
    typeof body.avatarId === "string" ? body.avatarId.trim() : "";

  if (!avatarId || !AVATAR_MAP[avatarId]) {
    return NextResponse.json(
      { error: "Invalid avatar selection." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchError } = await supabase
      .from("users")
      .select("selected_avatar_id, avatar_confirmed_at, avatar_locked")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (fetchError) {
      console.error("POST /api/avatar fetch error:", fetchError);
      return NextResponse.json(
        { error: "Failed to verify avatar lock status." },
        { status: 500 }
      );
    }

    const lockStatus = computeAvatarLockStatus(
      existing?.avatar_confirmed_at,
      existing?.avatar_locked
    );

    if (lockStatus.avatarLocked) {
      if (lockStatus.shouldPersistLock) {
        await supabase
          .from("users")
          .update({
            avatar_locked: true,
            updated_at: new Date().toISOString(),
          })
          .eq("clerk_user_id", userId);
      }

      return NextResponse.json(
        { error: "Avatar permanently locked" },
        { status: 403 }
      );
    }

    const nowIso = new Date().toISOString();

    // First confirmation: set avatar_confirmed_at = now(), avatar_locked = false
    if (!existing?.avatar_confirmed_at) {
      const { data: saved, error: upsertError } = await supabase
        .from("users")
        .upsert(
          {
            clerk_user_id: userId,
            selected_avatar_id: avatarId,
            avatar_confirmed_at: nowIso,
            avatar_locked: false,
            updated_at: nowIso,
          },
          { onConflict: "clerk_user_id" }
        )
        .select("selected_avatar_id, avatar_confirmed_at, avatar_locked")
        .single();

      if (upsertError) {
        console.error("POST /api/avatar first-confirm error:", upsertError);
        return NextResponse.json(
          { error: "Failed to confirm avatar." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        selectedAvatarId: saved.selected_avatar_id,
        avatarConfirmedAt: saved.avatar_confirmed_at,
        avatarLocked: false,
        daysRemaining: AVATAR_LOCK_WINDOW_DAYS,
      });
    }

    // Later change within 7 days: update ONLY selected_avatar_id (keep original avatar_confirmed_at)
    const { data: updated, error: updateError } = await supabase
      .from("users")
      .update({
        selected_avatar_id: avatarId,
        updated_at: nowIso,
      })
      .eq("clerk_user_id", userId)
      .select("selected_avatar_id, avatar_confirmed_at, avatar_locked")
      .single();

    if (updateError) {
      console.error("POST /api/avatar update error:", updateError);
      return NextResponse.json(
        { error: "Failed to update avatar." },
        { status: 500 }
      );
    }

    const updatedStatus = computeAvatarLockStatus(
      updated.avatar_confirmed_at,
      updated.avatar_locked
    );

    return NextResponse.json({
      selectedAvatarId: updated.selected_avatar_id,
      avatarConfirmedAt: updated.avatar_confirmed_at,
      avatarLocked: updatedStatus.avatarLocked,
      daysRemaining: updatedStatus.daysRemaining,
    });
  } catch (err) {
    console.error("POST /api/avatar error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Database configuration error.",
      },
      { status: 500 }
    );
  }
}
