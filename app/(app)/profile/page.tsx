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
        <p className="furniture text-[#A3A3A3]">Profile</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F5F5F0]">
          Your Quest Card
        </h1>
      </div>

      <Reveal delay={0.05}>
        <SpotlightCard className="flex flex-col items-center gap-8 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-8 sm:flex-row sm:items-start sm:justify-between">
          <ProfileAvatarFlip
            displayName={displayName}
            profilePictureUrl={profilePictureUrl}
            avatarImageUrl={avatarImageUrl}
            avatarLabel={avatarLabel}
          />

          <div className="w-full max-w-sm">
            <dl className="divide-y divide-[rgba(245,245,240,0.14)] border-y border-[rgba(245,245,240,0.14)]">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="furniture text-[#A3A3A3]">Name</dt>
                <dd className="truncate text-sm font-medium text-[#F5F5F0]">
                  {displayName}
                </dd>
              </div>

              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="furniture text-[#A3A3A3]">Email</dt>
                <dd className="truncate text-sm font-medium text-[#F5F5F0]">
                  {email || "Not set"}
                </dd>
              </div>

              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="furniture text-[#A3A3A3]">Profession</dt>
                <dd className="truncate text-sm font-medium text-[#F5F5F0]">
                  {profession || "Not set"}
                </dd>
              </div>

              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="furniture text-[#A3A3A3]">Avatar</dt>
                <dd className="truncate text-sm font-medium text-[#F5F5F0]">
                  {avatarLabel ?? "Not selected"}
                </dd>
              </div>

              {branch ? (
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="furniture text-[#A3A3A3]">Branch / Field</dt>
                  <dd className="truncate text-sm font-medium text-[#F5F5F0]">
                    {branch}
                  </dd>
                </div>
              ) : null}
            </dl>

            <Link
              href="/onboarding"
              className="mt-4 inline-flex w-full items-center justify-center rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316]"
            >
              Edit Profile
            </Link>
          </div>
        </SpotlightCard>
      </Reveal>

      <Reveal delay={0.1}>
        <section className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(245,245,240,0.14)] pb-4">
            <div>
              <p className="furniture text-[#A3A3A3]">Streak Badges</p>
              <h2 className="mt-1 text-lg font-bold text-[#F5F5F0]">
                <span className="tabular-nums text-[#EA580C]">
                  {unlockedCount}
                </span>{" "}
                of{" "}
                <span className="tabular-nums text-[#EA580C]">
                  {badges.length}
                </span>{" "}
                unlocked
              </h2>
            </div>

            <Link
              href="/rewards"
              className="inline-flex items-center gap-1 furniture text-[#F5F5F0] transition-colors hover:text-[#EA580C]"
            >
              View 30-Day Path <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={[
                  "flex flex-col items-center rounded-none border bg-[#050505] p-4 text-center",
                  badge.unlocked
                    ? "border-[#EA580C]"
                    : "border-[rgba(245,245,240,0.14)] opacity-70",
                ].join(" ")}
              >
                <BadgeEmblem badge={badge} unlocked={badge.unlocked} size="md" />
                <p className="mt-3 text-xs font-bold text-[#F5F5F0] tabular-nums">
                  {badge.days} Days
                </p>
                <p className="mt-0.5 text-[10px] text-[#A3A3A3]">
                  {badge.title.replace(/^\d+-Day\s+/, "")}
                </p>
                <span
                  className={[
                    "mt-2 inline-flex items-center gap-1 furniture",
                    badge.unlocked ? "text-[#EA580C]" : "text-[#A3A3A3]",
                  ].join(" ")}
                >
                  {badge.unlocked ? (
                    <>
                      <IconCheck className="h-3 w-3" /> Earned
                    </>
                  ) : (
                    <>
                      <IconLock className="h-3 w-3" />{" "}
                      <span className="tabular-nums">{badge.daysRemaining}</span>
                      d left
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
