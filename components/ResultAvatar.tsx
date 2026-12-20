"use client";

import { useEffect, useState } from "react";

// The player's avatar slides in from the bottom-left after a quiz and speaks a
// line based on how well they did. The dialogue is rendered in a bubble that
// animates in right beside the avatar.
export default function ResultAvatar({
  avatarUrl,
  name,
  dialogue,
  label,
}: {
  avatarUrl: string | null;
  name: string;
  dialogue: string;
  label: string;
}) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const initials = (() => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  })();

  return (
    <div className="pointer-events-none fixed bottom-5 left-4 z-40 flex items-end gap-3 sm:left-6">
      <div
        className={[
          "flex shrink-0 flex-col items-center transition-all duration-700 ease-out",
          shown ? "translate-x-0 translate-y-0 opacity-100" : "-translate-x-20 translate-y-10 opacity-0",
        ].join(" ")}
      >
        <span className="mb-1 rounded-full border border-[#8F2432] bg-[#5C111B] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F4F4F5]">
          {label}
        </span>
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={`${name} avatar`}
            className="h-28 w-28 object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.6)] sm:h-36 sm:w-36"
          />
        ) : (
          <span className="flex h-28 w-28 items-center justify-center text-2xl font-bold text-[#A1A1AA] sm:h-36 sm:w-36">
            {initials}
          </span>
        )}
      </div>

      <div
        className={[
          "mb-4 max-w-[220px] rounded-2xl rounded-bl-sm border border-[#2A2A2A] bg-[#161616] px-4 py-3 text-sm text-[#F4F4F5] shadow-lg transition-all duration-500 ease-out sm:max-w-xs",
          shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        ].join(" ")}
        style={{ transitionDelay: shown ? "260ms" : "0ms" }}
      >
        {dialogue}
      </div>
    </div>
  );
}
