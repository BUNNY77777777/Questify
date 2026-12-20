import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import ProfileAvatarFlip from "@/components/ProfileAvatarFlip";
import Reveal from "@/components/Reveal";
import SpotlightCard from "@/components/SpotlightCard";
import { AVATAR_MAP } from "@/lib/avatars";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Always read the freshest avatar/photo selection straight from Supabase.
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const clerkEmail = user.primaryEmailAddress?.emailAddress ?? "";
  const clerkName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  let displayName = clerkName || user.username || clerkEmail || "Adventurer";
  let email = clerkEmail;
  let profession = "";
  let branch = "";
  let profilePictureUrl: string | null = null;
  let avatarLabel: string | null = null;
  let avatarImageUrl: string | null = null;

  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("users")
      .select("name, email, profession, branch, profile_picture_url, selected_avatar_id")
      .eq("clerk_user_id", user.id)
      .maybeSingle();

    if (data) {
      displayName = data.name ?? displayName;
      email = data.email ?? email;
      profession = data.profession ?? "";
      branch = data.branch ?? "";
      profilePictureUrl = data.profile_picture_url ?? null;

      const selectedAvatarId = data.selected_avatar_id ?? null;
      if (selectedAvatarId) {
        const avatar = AVATAR_MAP[selectedAvatarId];
        avatarLabel = avatar?.label ?? selectedAvatarId;
        avatarImageUrl =
          avatar?.imageUrl ?? `/avatars/${selectedAvatarId}.png`;
      }
    }
  } catch {
    // Fall back to Clerk profile data if Supabase isn't configured yet
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
          Profile
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F4F4F5]">
          Your Quest Card
        </h1>
      </div>

      <Reveal delay={0.05}>
        <SpotlightCard className="flex flex-col items-center gap-8 rounded-md border border-[#2A2A2A] bg-[#161616] p-8 sm:flex-row sm:items-start sm:justify-between">
        <ProfileAvatarFlip
          displayName={displayName}
          profilePictureUrl={profilePictureUrl}
          avatarImageUrl={avatarImageUrl}
          avatarLabel={avatarLabel}
        />

        <div className="w-full max-w-sm space-y-4">
          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
              Name
            </span>
            <p className="text-sm font-medium text-[#F4F4F5]">{displayName}</p>
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
              Email
            </span>
            <p className="truncate text-sm font-medium text-[#F4F4F5]">
              {email || "Not set"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
                Profession
              </span>
              <p className="text-sm font-medium text-[#F4F4F5]">
                {profession || "Not set"}
              </p>
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
                Avatar
              </span>
              <p className="text-sm font-medium text-[#F4F4F5]">
                {avatarLabel ?? "Not selected"}
              </p>
            </div>
          </div>

          {branch ? (
            <div className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A1A1AA]">
                Branch / Field
              </span>
              <p className="text-sm font-medium text-[#F4F4F5]">{branch}</p>
            </div>
          ) : null}

          <Link
            href="/onboarding"
            className="mt-2 inline-flex w-full items-center justify-center rounded-md bg-[#5C111B] px-5 py-2.5 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28]"
          >
            Edit Profile
          </Link>
        </div>
        </SpotlightCard>
      </Reveal>
    </div>
  );
}
