"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/motion";

/** Share of the visible width one arrow click scrolls. */
const STEP = 0.85;

/**
 * Wraps one horizontal scroll row and adds, only where it overflows:
 * two round glass arrows over its edges (each scrolls ~one visible width,
 * and hides at its end) and a soft fade on each edge with more content.
 *
 * The row itself stays a native scroller (swipe, trackpad, keyboard focus).
 * Mark it with `data-scroll-row` and give it `scrollbar-none`:
 *   <ScrollRow><ul data-scroll-row className="flex overflow-x-auto scrollbar-none">…</ul></ScrollRow>
 *
 * The fades are overlays in the page color (not a mask), so popovers inside
 * the row (filter panels) are never faded. `fade={false}` for image strips.
 * The arrows are skipped by Tab: keyboard users move through the items
 * themselves, which scrolls the row natively.
 */
export default function ScrollRow({
  children,
  className,
  fade = true,
  label = "items",
}: {
  children: ReactNode;
  className?: string;
  fade?: boolean;
  /** For the arrow labels: "Scroll left through {label}". */
  label?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLElement | null>(null);
  const autoId = useId();
  const [rowId, setRowId] = useState<string>();
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const row = wrapRef.current?.querySelector<HTMLElement>("[data-scroll-row]");
    if (!row) return;
    rowRef.current = row;
    if (!row.id) row.id = `scroll-row-${autoId.replace(/:/g, "")}`;
    setRowId(row.id);

    const update = () => {
      const max = row.scrollWidth - row.clientWidth;
      const left = row.scrollLeft > 1;
      const right = max > 1 && row.scrollLeft < max - 1;
      setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
    };
    update();

    row.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(row);
    for (const child of Array.from(row.children)) resize.observe(child);
    // Items can arrive later (client lists, loaded images).
    const mutations = new MutationObserver(() => {
      for (const child of Array.from(row.children)) resize.observe(child);
      update();
    });
    mutations.observe(row, { childList: true });

    return () => {
      row.removeEventListener("scroll", update);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [autoId]);

  const scroll = (dir: -1 | 1) => {
    const row = rowRef.current;
    if (!row) return;
    row.scrollBy({ left: dir * row.clientWidth * STEP, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const arrow = (dir: -1 | 1, shown: boolean) => (
    <ScrollArrow dir={dir} shown={shown} controls={rowId} label={label} onClick={() => scroll(dir)} />
  );

  const edge = (side: "left" | "right", shown: boolean) =>
    fade && (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 z-10 w-12 from-background to-transparent transition-opacity duration-(--duration-slow)",
          side === "left" ? "left-0 bg-linear-to-r" : "right-0 bg-linear-to-l",
          shown ? "opacity-100" : "opacity-0",
        )}
      />
    );

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      {children}
      {edge("left", more.left)}
      {edge("right", more.right)}
      {arrow(-1, more.left)}
      {arrow(1, more.right)}
    </div>
  );
}

/**
 * The round glass arrow used by ScrollRow and the category marquee.
 * Skipped by Tab (the row's items are the keyboard path); hidden and inert
 * when there's nothing more on that side.
 */
export function ScrollArrow({
  dir,
  shown = true,
  controls,
  label,
  onClick,
}: {
  dir: -1 | 1;
  shown?: boolean;
  controls?: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-controls={controls}
      aria-label={`Scroll ${dir < 0 ? "left" : "right"} through ${label}`}
      aria-hidden={!shown || undefined}
      inert={!shown}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full",
        "bg-ink/60 text-ivory shadow-md ring-1 ring-glass-border backdrop-blur-md hover:bg-ink/80",
        "transition-ui duration-(--duration-base)",
        dir < 0 ? "left-1" : "right-1",
        shown ? "opacity-100" : "pointer-events-none opacity-0",
        focusRing,
      )}
    >
      {dir < 0 ? <ChevronLeft aria-hidden="true" className="size-5" /> : <ChevronRight aria-hidden="true" className="size-5" />}
    </button>
  );
}
