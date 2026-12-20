import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import BadgeEmblem from "@/components/BadgeEmblem";
import ProfileAvatarFlip from "@/components/ProfileAvatarFlip";
import Reveal from "@/components/Reveal";
import SpotlightCard from "@/components/SpotlightCard";
import { IconCheck, IconChevronRight, IconLock } from "@/components/icons";
import { AVATAR_MAP } from "@/lib/avatars";
import { getBadgeProgressList } from "@/lib/badges";
import { getUserStats, liveStreak } from "@/lib/stats-server";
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

  const stats = await getUserStats(user.id);
  const bestStreak = Math.max(stats.longestStreak, liveStreak(stats));
  const badges = getBadgeProgressList(bestStreak);
  const unlockedCount = badges.filter((badge) => badge.unlocked).length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <div className="mb-2">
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

      <Reveal delay={0.1}>
        <section className="rounded-md border border-[#2A2A2A] bg-[#161616] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2A2A] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
                Streak Badges
              </p>
              <h2 className="mt-1 text-lg font-bold text-[#F4F4F5]">
                {unlockedCount} of {badges.length} unlocked
              </h2>
            </div>

            <Link
              href="/rewards"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8323F] transition-colors hover:text-[#F4F4F5]"
            >
              View 30-Day Path <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {badges.map((badge) => (
              <div
                key={badge.id}
                style={
                  badge.unlocked ? { borderColor: badge.border } : undefined
                }
                className={[
                  "flex flex-col items-center rounded-lg border bg-[#0D0D0D] p-4 text-center",
                  badge.unlocked ? "" : "border-[#2A2A2A] opacity-70",
                ].join(" ")}
              >
                <BadgeEmblem badge={badge} unlocked={badge.unlocked} size="md" />
                <p className="mt-3 text-xs font-bold text-[#F4F4F5]">
                  {badge.days} Days
                </p>
                <p className="mt-0.5 text-[10px] text-[#A1A1AA]">
                  {badge.title.replace(/^\d+-Day\s+/, "")}
                </p>
                <span
                  className={[
                    "mt-2 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide",
                    badge.unlocked ? "text-[#E0A82E]" : "text-[#71717A]",
                  ].join(" ")}
                >
                  {badge.unlocked ? (
                    <>
                      <IconCheck className="h-3 w-3" /> Earned
                    </>
                  ) : (
                    <>
                      <IconLock className="h-3 w-3" /> {badge.daysRemaining}d left
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
