"use client";

import { useRef } from "react";

/**
 * Cursor-tracking spotlight. The pointer position is written to the `--mx` and
 * `--my` CSS variables and a masked radial gradient paints a soft deep-orange
 * highlight on the card's 1px border ring only. Drop-in wrapper: pass the
 * card's own classes (including its rounded-* utility) and it *becomes* the
 * card. Set `as="form"` when the card itself is a form so submit handlers still
 * work.
 */
export default function SpotlightCard({
  children,
  className = "",
  as = "div",
  onSubmit,
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "form";
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const ref = useRef<HTMLElement>(null);

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    const element = ref.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    element.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    element.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  const shared = {
    onPointerMove: handlePointerMove,
    className: `group/spot relative ${className}`,
    style: {
      "--mx": "50%",
      "--my": "50%",
    } as React.CSSProperties,
  };

  const overlay = (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
      style={{
        padding: "1px",
        background:
          "radial-gradient(220px circle at var(--mx) var(--my), rgba(234,88,12,0.55), rgba(249,115,22,0.12) 48%, transparent 72%)",
        WebkitMask:
          "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        WebkitMaskComposite: "xor",
        mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        maskComposite: "exclude",
      }}
    />
  );

  if (as === "form") {
    return (
      <form
        ref={ref as React.RefObject<HTMLFormElement>}
        onSubmit={onSubmit}
        {...shared}
      >
        {children}
        {overlay}
      </form>
    );
  }

  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} {...shared}>
      {children}
      {overlay}
    </div>
  );
}
