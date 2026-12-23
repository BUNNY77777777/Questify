"use client";

import { useEffect, useState } from "react";
import { AVATARS, type AvatarOption } from "@/lib/avatars";

export interface AvatarStatus {
  selectedAvatarId: string | null;
  avatarConfirmedAt: string | null;
  avatarLocked: boolean;
  daysRemaining: number;
}

interface AvatarSelectorProps {
  initialStatus?: AvatarStatus;
  onConfirmed?: (status: AvatarStatus) => void;
}

const DEFAULT_STATUS: AvatarStatus = {
  selectedAvatarId: null,
  avatarConfirmedAt: null,
  avatarLocked: false,
  daysRemaining: 7,
};

export default function AvatarSelector({
  initialStatus,
  onConfirmed,
}: AvatarSelectorProps) {
  const [status, setStatus] = useState<AvatarStatus>(
    initialStatus ?? DEFAULT_STATUS
  );
  const [pendingAvatar, setPendingAvatar] = useState<AvatarOption | null>(null);
  const [isLoading, setIsLoading] = useState(!initialStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchStatus() {
      try {
        const res = await fetch("/api/avatar", { cache: "no-store" });
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as AvatarStatus;
        if (active) {
          setStatus({
            selectedAvatarId: data.selectedAvatarId ?? null,
            avatarConfirmedAt: data.avatarConfirmedAt ?? null,
            avatarLocked: Boolean(data.avatarLocked),
            daysRemaining:
              typeof data.daysRemaining === "number" ? data.daysRemaining : 7,
          });
        }
      } catch {
        // Keep initial status if network request fails
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    fetchStatus();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!pendingAvatar) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting) {
        setPendingAvatar(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingAvatar, isSubmitting]);

  async function handleConfirm() {
    if (!pendingAvatar || status.avatarLocked) return;

    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarId: pendingAvatar.id }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setStatus((prev) => ({
            ...prev,
            avatarLocked: true,
            daysRemaining: 0,
          }));
        }
        setError(data?.error ?? "Could not save your avatar selection.");
        setPendingAvatar(null);
        return;
      }

      const nextStatus: AvatarStatus = {
        selectedAvatarId: data.selectedAvatarId,
        avatarConfirmedAt: data.avatarConfirmedAt,
        avatarLocked: Boolean(data.avatarLocked),
        daysRemaining:
          typeof data.daysRemaining === "number" ? data.daysRemaining : 7,
      };

      setStatus(nextStatus);
      setSuccessMessage(`Selected ${pendingAvatar.label} as your avatar.`);
      setPendingAvatar(null);
      onConfirmed?.(nextStatus);
    } catch {
      setError("Network error while saving avatar. Please try again.");
      setPendingAvatar(null);
    } finally {
      setIsSubmitting(false);
    }
  }

  const daysLabel =
    status.daysRemaining === 1
      ? "1 day left to change"
      : `${status.daysRemaining} days left to change`;

  // Split cleanly into stacked top-and-bottom rows
  const splitIndex = Math.ceil(AVATARS.length / 2);
  const topAvatars = AVATARS.slice(0, splitIndex);
  const bottomAvatars = AVATARS.slice(splitIndex);

  function renderAvatarCard(avatar: AvatarOption) {
    const isSelected = status.selectedAvatarId === avatar.id;
    const isDisabled = status.avatarLocked || isSubmitting;

    return (
      <button
        key={avatar.id}
        type="button"
        disabled={isDisabled}
        onClick={() => setPendingAvatar(avatar)}
        aria-pressed={isSelected}
        className={[
          // Animation 2: subtle scale/lift (1.03x) + crisp #F97316 underline/border reveal
          "group relative flex w-[160px] flex-col items-center rounded-none border bg-[#050505] p-4 text-center transition-all duration-200 ease-out focus:outline-none focus-visible:border-[#EA580C] sm:w-[190px]",
          isSelected
            ? "border-[#EA580C] bg-[#141414]"
            : "border-[rgba(245,245,240,0.14)]",
          isDisabled
            ? "cursor-not-allowed opacity-70"
            : "cursor-pointer hover:-translate-y-0.5 hover:scale-[1.03] hover:border-[#F97316]",
        ].join(" ")}
      >
        {isSelected ? (
          <span className="absolute top-2.5 right-2.5 rounded-none border border-[#EA580C] bg-[#141414] px-2 py-0.5 furniture text-[#EA580C]">
            {status.avatarLocked ? "Locked" : "Selected"}
          </span>
        ) : null}

        <div className="flex h-40 w-full items-end justify-center overflow-hidden rounded-none bg-[#0D0D0D] pt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatar.imageUrl}
            alt={avatar.label}
            className="h-full w-auto max-w-full object-contain"
          />
        </div>

        <span
          className={[
            "mt-3 border-b-2 pb-1 text-sm font-medium text-[#F5F5F0] transition-colors duration-200",
            isSelected
              ? "border-[#F97316]"
              : isDisabled
                ? "border-transparent"
                : "border-transparent group-hover:border-[#F97316]",
          ].join(" ")}
        >
          {avatar.label}
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-6">
      {/* 7-day window notice + clean days remaining / lock indicator */}
      <div className="flex flex-col gap-4 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-[#A3A3A3]">
          You have 7 days from your initial selection to change your avatar.
          After this period, your avatar will be permanently locked.
        </p>

        <div className="shrink-0">
          {status.avatarLocked ? (
            <span className="inline-flex items-center gap-1.5 rounded-none border border-[#EA580C] bg-[#141414] px-3 py-1.5 furniture text-[#F5F5F0]">
              Avatar permanently locked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-3 py-1.5 furniture text-[#F5F5F0]">
              {status.avatarConfirmedAt ? daysLabel : "7 days left to change"}
            </span>
          )}
        </div>
      </div>

      {error ? (
        <div className="rounded-none border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      {successMessage ? (
        <div className="rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] px-4 py-3 text-sm text-[#F5F5F0]">
          {successMessage}
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-[#A3A3A3]">Loading avatar status…</p>
      ) : null}

      {/* Stacked top-and-bottom (upside & downside) layout */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-stretch justify-center gap-4">
          {topAvatars.map((avatar) => renderAvatarCard(avatar))}
        </div>

        {bottomAvatars.length > 0 ? (
          <>
            <div className="mx-auto h-px w-full max-w-2xl bg-[rgba(245,245,240,0.14)]" />
            <div className="flex flex-wrap items-stretch justify-center gap-4">
              {bottomAvatars.map((avatar) => renderAvatarCard(avatar))}
            </div>
          </>
        ) : null}
      </div>

      {/* Confirmation Modal */}
      {pendingAvatar ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => {
            if (!isSubmitting) setPendingAvatar(null);
          }}
        >
          <div
            className="animate-modal-enter w-full max-w-md rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D] p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-40 w-40 items-end justify-center overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingAvatar.imageUrl}
                alt={pendingAvatar.label}
                className="h-full w-auto max-w-full object-contain"
              />
            </div>

            <h3
              id="avatar-confirm-title"
              className="font-display text-lg font-semibold text-[#F5F5F0]"
            >
              {pendingAvatar.label}
            </h3>

            <p className="mt-2 text-sm text-[#A3A3A3]">
              Are you sure you want to select this avatar as your permanent
              avatar?
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setPendingAvatar(null)}
                className="cursor-pointer rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505] px-5 py-2.5 furniture text-[#F5F5F0] transition-colors hover:bg-[#141414] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Go Back
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirm}
                className="cursor-pointer rounded-none bg-[#EA580C] px-5 py-2.5 furniture font-bold text-[#050505] transition-colors hover:bg-[#F97316] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Confirming…" : "Confirm Selection"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
