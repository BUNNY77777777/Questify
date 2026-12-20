import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import OnboardingFlow from "@/components/OnboardingFlow";
import { computeAvatarLockStatus } from "@/lib/avatar-lock";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const user = await currentUser();
  if (!user) {
    redirect("/sign-in");
  }

  const resolvedSearchParams = await searchParams;
  const requestedAvatarsStep =
    resolvedSearchParams.step === "avatars" ||
    resolvedSearchParams.step === "avatar" ||
    resolvedSearchParams.step === "2";

  const clerkEmail = user.primaryEmailAddress?.emailAddress ?? "";
  const clerkName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  let existingProfile = {
    name: clerkName || user.username || "",
    email: clerkEmail,
    age: null as number | null,
    profession: "" as "Student" | "Working" | "Other" | "",
    branch: "",
    interests: "",
    profilePictureUrl: null as string | null,
  };

  let initialAvatarStatus = {
    selectedAvatarId: null as string | null,
    avatarConfirmedAt: null as string | null,
    avatarLocked: false,
    daysRemaining: 7,
  };

  let hasCompletedStepOne = false;

  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from("users")
      .select(
        "name, email, age, profession, branch, interests, profile_picture_url, selected_avatar_id, avatar_confirmed_at, avatar_locked"
      )
      .eq("clerk_user_id", user.id)
      .maybeSingle();

    if (data) {
      const validProfession =
        data.profession === "Student" ||
        data.profession === "Working" ||
        data.profession === "Other"
          ? data.profession
          : "";

      existingProfile = {
        name: data.name ?? existingProfile.name,
        email: data.email ?? clerkEmail,
        age: typeof data.age === "number" ? data.age : null,
        profession: validProfession,
        branch: data.branch ?? "",
        interests: data.interests ?? "",
        profilePictureUrl: data.profile_picture_url ?? null,
      };

      hasCompletedStepOne = Boolean(
        data.name && typeof data.age === "number" && validProfession
      );

      const lockStatus = computeAvatarLockStatus(
        data.avatar_confirmed_at,
        data.avatar_locked
      );

      if (lockStatus.shouldPersistLock) {
        await supabase
          .from("users")
          .update({
            avatar_locked: true,
            updated_at: new Date().toISOString(),
          })
          .eq("clerk_user_id", user.id);
      }

      initialAvatarStatus = {
        selectedAvatarId: data.selected_avatar_id ?? null,
        avatarConfirmedAt: data.avatar_confirmed_at ?? null,
        avatarLocked: lockStatus.avatarLocked,
        daysRemaining: lockStatus.daysRemaining,
      };
    }
  } catch (err) {
    console.error("OnboardingPage initial fetch error:", err);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <OnboardingFlow
        initialProfile={existingProfile}
        initialAvatarStatus={initialAvatarStatus}
        initialStep={requestedAvatarsStep || hasCompletedStepOne ? 2 : 1}
      />
    </div>
  );
}
