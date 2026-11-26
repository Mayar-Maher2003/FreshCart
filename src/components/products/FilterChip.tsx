"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/cn";

export const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors",
    focusRing,
    active
      ? "border-primary bg-sage-light text-primary"
      : "border-border bg-surface text-text hover:border-sage hover:bg-sage-light",
  );

type FilterChipProps = {
  label: string;
  active?: boolean;
  /** Receives `close` so options can close the menu after choosing. */
  children: (close: () => void) => ReactNode;
};

/**
 * A pill button that opens a small panel. The panel is position: fixed so the
 * horizontally scrolling chip row can't clip it.
 */
export default function FilterChip({ label, active = false, children }: FilterChipProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const close = () => setOpen(false);

  const toggle = () => {
    if (open) return close();
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(288, window.innerWidth - 32); // matches w-72
      const left = Math.max(16, Math.min(rect.left, window.innerWidth - width - 16));
      setPos({ top: rect.bottom + 8, left });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const button = buttonRef.current;

    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !button?.contains(target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button?.focus();
      }
    };
    const onScroll = (e: Event) => {
      // Ignore scrolling inside the panel itself (long lists).
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    };

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={chipClass(active)}
      >
        {label}
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          // Long option lists scroll natively, not the page.
          data-lenis-prevent
          style={{ top: pos.top, left: pos.left }}
          className="fixed z-30 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface p-2 shadow-lg"
        >
          {children(close)}
        </div>
      )}
    </>
  );
}
