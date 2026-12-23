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
      <div className="border-b border-[rgba(245,245,240,0.14)] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="furniture tabular-nums text-[#EA580C]">
              Step {String(step).padStart(2, "0")} / 02
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F5F5F0] sm:text-4xl">
              {step === 1 ? "Tell us about yourself" : "Choose your avatar"}
            </h1>
            <span className="script-mark mt-3 inline-block text-2xl leading-none">
              {step === 1 ? "let's begin" : "pick your look"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={[
                "flex cursor-pointer items-center gap-2 border-l-2 px-3.5 py-2 furniture transition-colors",
                step === 1
                  ? "border-l-[#EA580C] bg-[#141414] text-[#F5F5F0]"
                  : "border-l-transparent bg-[#0D0D0D] text-[#A3A3A3] hover:bg-[#141414] hover:text-[#F5F5F0]",
              ].join(" ")}
            >
              <span
                className={
                  step === 1 ? "tabular-nums text-[#EA580C]" : "tabular-nums"
                }
              >
                01
              </span>
              Profile
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className={[
                "flex cursor-pointer items-center gap-2 border-l-2 px-3.5 py-2 furniture transition-colors",
                step === 2
                  ? "border-l-[#EA580C] bg-[#141414] text-[#F5F5F0]"
                  : "border-l-transparent bg-[#0D0D0D] text-[#A3A3A3] hover:bg-[#141414] hover:text-[#F5F5F0]",
              ].join(" ")}
            >
              <span
                className={
                  step === 2 ? "tabular-nums text-[#EA580C]" : "tabular-nums"
                }
              >
                02
              </span>
              Avatars
            </button>
          </div>
        </div>

        {/* Thin orange progress rail across steps */}
        <div className="mt-5 h-px w-full bg-[rgba(245,245,240,0.14)]">
          <div
            className="h-px bg-[#EA580C] transition-all duration-300 ease-out"
            style={{ width: step === 1 ? "50%" : "100%" }}
          />
        </div>
      </div>

      {step === 1 ? (
        <form
          key="step-1"
          onSubmit={handleStepOneSubmit}
          className="animate-step-enter rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6 sm:p-8"
        >
          {error ? (
            <div className="mb-6 rounded-none border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : null}

          <div className="mb-8 flex flex-col gap-5 border-b border-[rgba(245,245,240,0.14)] pb-8 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505]">
              {profilePictureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profilePictureUrl}
                  alt="Profile picture preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-xl text-[#7A7A7A]">
                  {pictureInitials}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <span className="furniture block text-[#A3A3A3]">
                Profile Picture{" "}
                <span className="text-[#7A7A7A]">(optional)</span>
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="onboarding-picture"
                  className={[
                    "rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414]",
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
                <span className="text-xs text-[#A3A3A3]">
                  JPG, PNG, WebP or GIF up to 15 MB (large photos are optimized
                  automatically).
                </span>
              </div>

              {pictureError ? (
                <p className="text-xs text-red-300">{pictureError}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-name"
                className="furniture block text-[#A3A3A3]"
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
                className="w-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2.5 text-sm text-[#F5F5F0] placeholder-[#7A7A7A] focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-email"
                className="furniture block text-[#A3A3A3]"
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
                className="w-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2.5 text-sm text-[#F5F5F0] placeholder-[#7A7A7A] focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="onboarding-age"
                className="furniture block text-[#A3A3A3]"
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
                className="w-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2.5 text-sm text-[#F5F5F0] placeholder-[#7A7A7A] focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="furniture block text-[#A3A3A3]">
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
                        "cursor-pointer rounded-none border px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "border-[#EA580C] bg-[#141414] text-[#F5F5F0]"
                          : "border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:bg-[#141414] hover:text-[#F5F5F0]",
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
                className="furniture block text-[#A3A3A3]"
              >
                Branch / Field{" "}
                <span className="text-[#7A7A7A]">(optional)</span>
              </label>
              <input
                id="onboarding-branch"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="e.g. Computer Science, ECE, Product Design"
                className="w-full rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2.5 text-sm text-[#F5F5F0] placeholder-[#7A7A7A] focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="onboarding-interests"
                className="furniture block text-[#A3A3A3]"
              >
                What are your interests / topics you want to learn?
              </label>
              <textarea
                id="onboarding-interests"
                rows={3}
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g. Machine learning, system design, Indian history, React, finance..."
                className="w-full resize-y rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-2.5 text-sm text-[#F5F5F0] placeholder-[#7A7A7A] focus:border-[#EA580C] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse items-center justify-between gap-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="text-sm text-[#A3A3A3] transition-colors hover:text-[#F5F5F0]"
            >
              Back to Dashboard
            </Link>
            <button
              type="submit"
              disabled={isSaving}
              className="w-full cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSaving ? "Saving…" : "Save & Choose Avatar"}
            </button>
          </div>
        </form>
      ) : (
        <div
          key="step-2"
          className="animate-step-enter space-y-6 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6 sm:p-8"
        >
          <AvatarSelector
            initialStatus={initialAvatarStatus}
            onConfirmed={(next) => setSelectedAvatarId(next.selectedAvatarId)}
          />

          <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-[rgba(245,245,240,0.14)] pt-6 sm:flex-row">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414]"
            >
              Back to Profile
            </button>
            <Link
              href="/dashboard"
              className={[
                "w-full rounded-none px-5 py-2.5 text-center furniture transition-colors sm:w-auto",
                selectedAvatarId
                  ? "bg-[#EA580C] font-bold text-[#050505] hover:bg-[#F97316]"
                  : "border border-[rgba(245,245,240,0.14)] bg-[#050505] text-[#A3A3A3] hover:bg-[#141414] hover:text-[#F5F5F0]",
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
