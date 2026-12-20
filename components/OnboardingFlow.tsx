"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import AvatarSelector, { type AvatarStatus } from "@/components/AvatarSelector";

const PROFESSIONS = ["Student", "Working", "Other"] as const;
type Profession = (typeof PROFESSIONS)[number];

const ALLOWED_PICTURE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
// Reject absurdly large files before we ever try to read them into memory.
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB
// Hard ceiling for the (post-compression) payload sent to the server.
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
// Anything larger than this gets downscaled/re-encoded on the client first.
const COMPRESS_THRESHOLD_BYTES = 1024 * 1024; // 1 MB
const MAX_IMAGE_DIMENSION = 1280;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read the selected image."));
    image.src = src;
  });
}

// Downscale + re-encode large images so uploads (and the data-URL fallback) stay small.
async function compressImage(file: File): Promise<Blob> {
  if (file.size <= COMPRESS_THRESHOLD_BYTES) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(objectUrl);
    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(image.width, image.height)
    );
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", 0.82);
    });

    return blob ?? file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface InitialProfile {
  name: string;
  email: string;
  age: number | null;
  profession: Profession | "";
  branch: string;
  interests: string;
  profilePictureUrl: string | null;
}

interface OnboardingFlowProps {
  initialProfile: InitialProfile;
  initialAvatarStatus: AvatarStatus;
  initialStep: 1 | 2;
}

export default function OnboardingFlow({
  initialProfile,
  initialAvatarStatus,
  initialStep,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2>(initialStep);
  const [name, setName] = useState(initialProfile.name);
  const [email, setEmail] = useState(initialProfile.email);
  const [age, setAge] = useState(
    initialProfile.age !== null ? String(initialProfile.age) : ""
  );
  const [profession, setProfession] = useState<Profession | "">(
    initialProfile.profession
  );
  const [branch, setBranch] = useState(initialProfile.branch);
  const [interests, setInterests] = useState(initialProfile.interests);
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(
    initialProfile.profilePictureUrl
  );
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [selectedAvatarId, setSelectedAvatarId] = useState<string | null>(
    initialAvatarStatus.selectedAvatarId
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pictureInitials = name.trim()
    ? name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : "?";

  async function handleProfilePictureChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPictureError(null);

    if (!ALLOWED_PICTURE_TYPES.includes(file.type)) {
      setPictureError("Only JPG, PNG, WebP, or GIF images are allowed.");
      return;
    }

    if (file.size === 0 || file.size > MAX_INPUT_BYTES) {
      setPictureError("Image must be smaller than 15 MB.");
      return;
    }

    setIsUploadingPicture(true);
    try {
      const compressed = await compressImage(file);

      if (compressed.size > MAX_UPLOAD_BYTES) {
        setPictureError(
          "Image is still too large after resizing. Please choose a smaller photo."
        );
        return;
      }

      const formData = new FormData();
      const fileName =
        compressed.type === "image/jpeg" ? "profile.jpg" : file.name;
      formData.append("file", compressed, fileName);

      const res = await fetch("/api/profile-picture", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setPictureError(data?.error ?? "Failed to upload your photo.");
        return;
      }

      setProfilePictureUrl(data.profilePictureUrl ?? null);
    } catch {
      setPictureError("Network error while uploading photo. Please try again.");
    } finally {
      setIsUploadingPicture(false);
    }
  }

  async function handleStepOneSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsedAge = Number(age);
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 5 || parsedAge > 120) {
      setError("Please enter a valid age between 5 and 120.");
      return;
    }
    if (!profession) {
      setError("Please select your profession.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          age: parsedAge,
          profession,
          branch: branch.trim(),
          interests: interests.trim(),
          ...(profilePictureUrl ? { profilePictureUrl } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to save your details.");
        return;
      }

      // Immediately transition directly into the avatars view
      setStep(2);
    } catch {
      setError("Network error while saving details. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Step progress header */}
      <div className="flex flex-col gap-4 border-b border-[#2A2A2A] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
            Step {step} of 2
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#F4F4F5]">
            {step === 1 ? "Tell us about yourself" : "Choose your avatar"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={[
              "cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
              step === 1
                ? "bg-[#5C111B] text-[#F4F4F5]"
                : "border border-[#2A2A2A] bg-[#161616] text-[#A1A1AA] hover:border-[#8F2432] hover:text-[#F4F4F5]",
            ].join(" ")}
          >
            1. Profile
          </button>
          <button
            type="button"
            onClick={() => setStep(2)}
            className={[
              "cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
              step === 2
                ? "bg-[#5C111B] text-[#F4F4F5]"
                : "border border-[#2A2A2A] bg-[#161616] text-[#A1A1AA] hover:border-[#8F2432] hover:text-[#F4F4F5]",
            ].join(" ")}
          >
            2. Avatars
          </button>
        </div>
      </div>

      {step === 1 ? (
        <form
          key="step-1"
          onSubmit={handleStepOneSubmit}
          className="animate-step-enter rounded-md border border-[#2A2A2A] bg-[#161616] p-6 sm:p-8"
        >
          {error ? (
            <div className="mb-6 rounded-md border border-[#8F2432] bg-[#5C111B]/25 px-4 py-3 text-sm text-[#F4F4F5]">
              {error}
            </div>
          ) : null}

          <div className="mb-8 flex flex-col gap-5 border-b border-[#2A2A2A] pb-8 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#2A2A2A] bg-[#0D0D0D]">
              {profilePictureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profilePictureUrl}
                  alt="Profile picture preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-lg font-semibold text-[#A1A1AA]">
                  {pictureInitials}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#F4F4F5]">
                Profile Picture{" "}
                <span className="text-xs font-normal text-[#A1A1AA]">
                  (optional)
                </span>
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="onboarding-picture"
                  className={[
                    "rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2 text-sm font-medium text-[#F4F4F5] transition-colors hover:border-[#8F2432]",
                    isUploadingPicture
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer",
                  ].join(" ")}
                >
                  {isUploadingPicture
                    ? "Uploading…"
                    : profilePictureUrl
                      ? "Change Photo"
                      : "Upload Photo"}
                </label>
                <input
                  id="onboarding-picture"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  disabled={isUploadingPicture}
                  onChange={handleProfilePictureChange}
                />
                <span className="text-xs text-[#A1A1AA]">
                  JPG, PNG, WebP or GIF up to 15 MB (large photos are optimized
                  automatically).
                </span>
              </div>

              {pictureError ? (
                <p className="text-xs text-[#8F2432]">{pictureError}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-name"
                className="block text-sm font-medium text-[#F4F4F5]"
              >
                Full Name
              </label>
              <input
                id="onboarding-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder-[#666666] focus:border-[#8F2432] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-email"
                className="block text-sm font-medium text-[#F4F4F5]"
              >
                Email
              </label>
              <input
                id="onboarding-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder-[#666666] focus:border-[#8F2432] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-age"
                className="block text-sm font-medium text-[#F4F4F5]"
              >
                Age
              </label>
              <input
                id="onboarding-age"
                type="number"
                min={5}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 21"
                className="w-full rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder-[#666666] focus:border-[#8F2432] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[#F4F4F5]">
                Profession
              </span>
              <div className="grid grid-cols-3 gap-2">
                {PROFESSIONS.map((item) => {
                  const active = profession === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setProfession(item)}
                      className={[
                        "cursor-pointer rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "border-[#8F2432] bg-[#5C111B] text-[#F4F4F5]"
                          : "border-[#2A2A2A] bg-[#0D0D0D] text-[#A1A1AA] hover:border-[#8F2432] hover:text-[#F4F4F5]",
                      ].join(" ")}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="onboarding-branch"
                className="block text-sm font-medium text-[#F4F4F5]"
              >
                Branch / Field{" "}
                <span className="text-xs font-normal text-[#A1A1AA]">
                  (optional)
                </span>
              </label>
              <input
                id="onboarding-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="e.g. Computer Science, ECE, Product Design"
                className="w-full rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder-[#666666] focus:border-[#8F2432] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="onboarding-interests"
                className="block text-sm font-medium text-[#F4F4F5]"
              >
                What are your interests / topics you want to learn?
              </label>
              <textarea
                id="onboarding-interests"
                rows={3}
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g. Machine learning, system design, Indian history, React, finance..."
                className="w-full resize-y rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder-[#666666] focus:border-[#8F2432] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse items-center justify-between gap-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="text-sm text-[#A1A1AA] transition-colors hover:text-[#F4F4F5]"
            >
              Back to Dashboard
            </Link>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full cursor-pointer rounded-md bg-[#5C111B] px-7 py-3 text-sm font-semibold text-[#F4F4F5] transition-colors hover:bg-[#7A1C28] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSaving ? "Saving…" : "Save & Choose Avatar"}
            </button>
          </div>
        </form>
      ) : (
        <div
          key="step-2"
          className="animate-step-enter space-y-6 rounded-md border border-[#2A2A2A] bg-[#161616] p-6 sm:p-8"
        >
          <AvatarSelector
            initialStatus={initialAvatarStatus}
            onConfirmed={(next) => setSelectedAvatarId(next.selectedAvatarId)}
          />

          <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-[#2A2A2A] pt-6 sm:flex-row">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="cursor-pointer rounded-md border border-[#2A2A2A] bg-[#0D0D0D] px-5 py-2.5 text-sm font-medium text-[#F4F4F5] transition-colors hover:border-[#8F2432]"
            >
              Back to Profile
            </button>
            <Link
              href="/dashboard"
              className={[
                "w-full rounded-md px-7 py-2.5 text-center text-sm font-semibold transition-colors sm:w-auto",
                selectedAvatarId
                  ? "bg-[#5C111B] text-[#F4F4F5] hover:bg-[#7A1C28]"
                  : "border border-[#2A2A2A] bg-[#0D0D0D] text-[#A1A1AA] hover:border-[#8F2432] hover:text-[#F4F4F5]",
              ].join(" ")}
            >
              {selectedAvatarId ? "Go to Dashboard" : "Skip for now"}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
