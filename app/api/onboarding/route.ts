import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const ALLOWED_PROFESSIONS = new Set(["Student", "Working", "Other"]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidProfilePictureUrl(value: string): boolean {
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return value.length <= 2048;
  }
  if (/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    return value.length <= 3 * 1024 * 1024;
  }
  return false;
}

interface OnboardingPayload {
  name?: unknown;
  email?: unknown;
  age?: unknown;
  profession?: unknown;
  branch?: unknown;
  interests?: unknown;
  profilePictureUrl?: unknown;
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: OnboardingPayload;
  try {
    body = (await req.json()) as OnboardingPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 100) {
    return NextResponse.json(
      { error: "Please provide a valid name (1-100 characters)." },
      { status: 400 }
    );
  }

  const ageNumber =
    typeof body.age === "number"
      ? body.age
      : typeof body.age === "string"
        ? Number(body.age)
        : NaN;

  if (!Number.isInteger(ageNumber) || ageNumber < 5 || ageNumber > 120) {
    return NextResponse.json(
      { error: "Please provide a valid age between 5 and 120." },
      { status: 400 }
    );
  }

  const profession =
    typeof body.profession === "string" ? body.profession.trim() : "";
  if (!ALLOWED_PROFESSIONS.has(profession)) {
    return NextResponse.json(
      { error: "Profession must be Student, Working, or Other." },
      { status: 400 }
    );
  }

  const branchRaw = typeof body.branch === "string" ? body.branch.trim() : "";
  const branch = branchRaw.length > 0 ? branchRaw.slice(0, 100) : null;

  const interestsRaw =
    typeof body.interests === "string" ? body.interests.trim() : "";
  const interests =
    interestsRaw.length > 0 ? interestsRaw.slice(0, 1000) : null;

  const submittedProfilePic =
    typeof body.profilePictureUrl === "string"
      ? body.profilePictureUrl.trim()
      : "";

  if (submittedProfilePic && !isValidProfilePictureUrl(submittedProfilePic)) {
    return NextResponse.json(
      { error: "Invalid profile picture format." },
      { status: 400 }
    );
  }

  const submittedEmail =
    typeof body.email === "string" ? body.email.trim() : "";
  const user = await currentUser();
  const clerkEmail = user?.primaryEmailAddress?.emailAddress ?? "";
  const email = submittedEmail || clerkEmail;

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "Please provide a valid email address." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const upsertPayload: Record<string, unknown> = {
      clerk_user_id: userId,
      name,
      email,
      age: ageNumber,
      profession,
      branch,
      interests,
      updated_at: new Date().toISOString(),
    };

    if (submittedProfilePic) {
      upsertPayload.profile_picture_url = submittedProfilePic;
    }

    const { data, error } = await supabase
      .from("users")
      .upsert(upsertPayload, { onConflict: "clerk_user_id" })
      .select(
        "clerk_user_id, name, email, age, profession, branch, interests, profile_picture_url, selected_avatar_id, avatar_confirmed_at, avatar_locked"
      )
      .single();

    if (error) {
      console.error("POST /api/onboarding Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to save onboarding details." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      profile: {
        name: data.name,
        email: data.email,
        age: data.age,
        profession: data.profession,
        branch: data.branch,
        interests: data.interests,
        profilePictureUrl: data.profile_picture_url,
        selectedAvatarId: data.selected_avatar_id,
        avatarConfirmedAt: data.avatar_confirmed_at,
        avatarLocked: data.avatar_locked,
      },
    });
  } catch (err) {
    console.error("POST /api/onboarding error:", err);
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
