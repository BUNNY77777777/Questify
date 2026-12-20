import { currentUser } from "@clerk/nextjs/server";
import { AVATAR_MAP } from "@/lib/avatars";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface PlayerProfile {
  displayName: string;
  avatarUrl: string | null;
}

// Resolves the display name + image for a player. By default the stored profile
// photo wins (used by rooms); pass "character" to prefer the selected TFI avatar
// instead, which is what the post-quiz reaction should show.
export async function getPlayerProfile(
  userId: string,
  prefer: "photo" | "character" = "photo"
): Promise<PlayerProfile> {
  let displayName: string | null = null;
  let avatarUrl: string | null = null;

  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("users")
      .select("name, profile_picture_url, selected_avatar_id")
      .eq("clerk_user_id", userId)
      .maybeSingle();

    if (data) {
      if (typeof data.name === "string" && data.name.trim()) {
        displayName = data.name.trim();
      }
      const characterUrl = data.selected_avatar_id
        ? AVATAR_MAP[data.selected_avatar_id]?.imageUrl ??
          `/avatars/${data.selected_avatar_id}.png`
        : null;
      const photoUrl = data.profile_picture_url ?? null;
      avatarUrl =
        prefer === "character"
          ? characterUrl ?? photoUrl
          : photoUrl ?? characterUrl;
    }
  } catch (err) {
    console.error("getPlayerProfile Supabase error:", err);
  }

  if (!displayName || !avatarUrl) {
    try {
      const user = await currentUser();
      if (!displayName) {
        displayName =
          [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
          user?.username ||
          user?.primaryEmailAddress?.emailAddress ||
          "Adventurer";
      }
      if (!avatarUrl && user?.imageUrl) {
        avatarUrl = user.imageUrl;
      }
    } catch (err) {
      console.error("getPlayerProfile Clerk error:", err);
    }
  }

  return {
    displayName: displayName ?? "Adventurer",
    avatarUrl: avatarUrl ?? null,
  };
}
