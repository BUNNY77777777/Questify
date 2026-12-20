import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const BUCKET_NAME = "profile-pictures";

function isValidImageUrl(value: string): boolean {
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return value.length <= 2048;
  }
  if (
    /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)
  ) {
    // Rough size cap matching 2MB binary (~2.7MB base64)
    return value.length <= 3 * 1024 * 1024;
  }
  return false;
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  let profilePictureUrl = "";
  let storageMode: "supabase" | "data-url" | "url" = "url";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid form data." },
        { status: 400 }
      );
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TYPES.get(file.type);
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or GIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be smaller than 2 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const storagePath = `${userId}/profile.${ext}`;

    // Try Supabase Storage first; fall back cleanly to a validated data URL when the
    // bucket is missing, private, or otherwise unreachable.
    try {
      const supabase = getSupabaseAdmin();

      // Best-effort: make sure the public bucket exists so uploads succeed.
      const { data: bucket } = await supabase.storage.getBucket(BUCKET_NAME);
      if (!bucket) {
        await supabase.storage.createBucket(BUCKET_NAME, { public: true });
      }

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, buffer, {
          contentType: file.type,
          upsert: true,
        });

      if (!uploadError) {
        const { data: publicData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(storagePath);

        if (publicData?.publicUrl) {
          profilePictureUrl = `${publicData.publicUrl}?v=${Date.now()}`;
          storageMode = "supabase";
        }
      }
    } catch {
      // Fall back to validated data URL below
    }

    if (!profilePictureUrl) {
      profilePictureUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
      storageMode = "data-url";
    }
  } else {
    let body: { profilePictureUrl?: unknown };
    try {
      body = (await req.json()) as { profilePictureUrl?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const rawUrl =
      typeof body.profilePictureUrl === "string"
        ? body.profilePictureUrl.trim()
        : "";

    if (!rawUrl || !isValidImageUrl(rawUrl)) {
      return NextResponse.json(
        { error: "Invalid profile picture URL or format." },
        { status: 400 }
      );
    }

    profilePictureUrl = rawUrl;
    storageMode = rawUrl.startsWith("data:") ? "data-url" : "url";
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("users").upsert(
      {
        clerk_user_id: userId,
        profile_picture_url: profilePictureUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "clerk_user_id" }
    );

    if (error) {
      console.error("POST /api/profile-picture Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to save profile picture." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      profilePictureUrl,
      storage: storageMode,
    });
  } catch (err) {
    console.error("POST /api/profile-picture error:", err);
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

