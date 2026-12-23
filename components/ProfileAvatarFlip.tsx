"use client";

import { useRef, useState, type PointerEvent } from "react";

interface ProfileAvatarFlipProps {
  displayName: string;
  profilePictureUrl: string | null;
  avatarImageUrl: string | null;
  avatarLabel: string | null;
}

// Degrees of rotation applied per pixel dragged horizontally.
const DRAG_SENSITIVITY = 0.8;

function normalizeDeg(deg: number) {
  return ((deg % 360) + 360) % 360;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileAvatarFlip({
  displayName,
  profilePictureUrl,
  avatarImageUrl,
  avatarLabel,
}: ProfileAvatarFlipProps) {
  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef({ startX: 0, startRotation: 0 });

  const showBack = normalizeDeg(rotation) > 90 && normalizeDeg(rotation) < 270;
  const initials = getInitials(displayName);

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startRotation: rotation };
    setIsDragging(true);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;
    const deltaX = e.clientX - drag.current.startX;
    setRotation(drag.current.startRotation + deltaX * DRAG_SENSITIVITY);
  }

  function handlePointerRelease(e: PointerEvent<HTMLDivElement>) {
    if (!isDragging) return;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Snap to the nearest face (0° = front, 180° = back), keeping it closest
    // to the current angle so the release motion stays smooth and short.
    const normalized = normalizeDeg(rotation);
    const base = normalized > 90 && normalized < 270 ? 180 : 0;
    const turns = Math.round((rotation - base) / 360);
    setRotation(base + turns * 360);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div style={{ perspective: "1000px" }}>
        <div
          role="group"
          aria-label="Profile card. Swipe left or right to flip between your photo and avatar."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerRelease}
          onPointerCancel={handlePointerRelease}
          className="relative h-72 w-60 cursor-grab touch-none select-none active:cursor-grabbing sm:h-80 sm:w-64"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateY(${rotation}deg)`,
            transition: isDragging
              ? "none"
              : "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Front — uploaded profile picture (or initials fallback) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#0D0D0D]"
            style={{ backfaceVisibility: "hidden" }}
          >
            <span className="furniture absolute left-4 top-3 text-[#A3A3A3]">
              Profile
            </span>

            {profilePictureUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profilePictureUrl}
                alt={`${displayName} profile picture`}
                draggable={false}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#050505]">
                <span className="font-display text-5xl font-bold tracking-tight text-[#F5F5F0]">
                  {initials}
                </span>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 border-t border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-3">
              <p className="truncate text-sm font-semibold text-[#F5F5F0]">
                {displayName}
              </p>
            </div>
          </div>

          {/* Back — selected transparent TFI avatar */}
          <div
            className="absolute inset-0 overflow-hidden rounded-none border border-[rgba(245,245,240,0.14)] bg-[#050505]"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <span className="furniture absolute left-4 top-3 z-10 text-[#A3A3A3]">
              Avatar
            </span>

            {avatarImageUrl ? (
              <div className="flex h-full w-full items-end justify-center p-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarImageUrl}
                  alt={avatarLabel ?? "Selected avatar"}
                  draggable={false}
                  className="h-full w-auto max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center px-6 text-center">
                <p className="text-sm text-[#A3A3A3]">
                  No avatar selected yet.
                </p>
              </div>
            )}

            {avatarLabel ? (
              <div className="absolute inset-x-0 bottom-0 border-t border-[rgba(245,245,240,0.14)] bg-[#050505] px-4 py-3">
                <p className="truncate text-sm font-semibold text-[#F5F5F0]">
                  {avatarLabel}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <p className="furniture text-[#A3A3A3]">
        Swipe left or right to flip
        {showBack ? " · avatar side" : ""}
      </p>
    </div>
  );
}
