"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/cn";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  /** Rendered as the dialog heading. Omit it and pass `labelledBy` to use your own heading. */
  title?: string;
  /** id of a heading inside `children`, when `title` is omitted. */
  labelledBy?: string;
  description?: string;
  size?: "md" | "lg";
  /** Bottom sheet on mobile, centered modal from `sm` up. */
  sheet?: boolean;
  /** Position overrides for the close button. */
  closeClassName?: string;
  children?: ReactNode;
};

/**
 * Locks page scroll while a dialog is open. The scrollbar's width is added as
 * padding so the page doesn't shift sideways when it disappears.
 */
function lockPageScroll() {
  const html = document.documentElement;
  const scrollbar = window.innerWidth - html.clientWidth;
  const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
  html.style.overflow = "hidden";
  if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`;
  return () => {
    html.style.overflow = prev.overflow;
    html.style.paddingRight = prev.paddingRight;
  };
}

/**
 * Modal built on the native <dialog>: focus trap, Escape, and focus returning
 * to the button that opened it all come for free.
 */
export default function Dialog({
  open,
  onClose,
  title,
  labelledBy,
  description,
  size = "md",
  sheet = false,
  closeClassName,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (open) return lockPageScroll();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Click on the backdrop closes it.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby={title ? titleId : labelledBy}
      aria-describedby={description ? descId : undefined}
      className={cn(
        "overflow-y-auto overscroll-contain bg-surface p-0 text-text shadow-lg backdrop:bg-text/40",
        size === "lg" ? "sm:max-w-[880px]" : "sm:max-w-md",
        sheet
          ? // Mobile: full-width sheet pinned to the bottom. sm+: centered.
            "mx-0 mb-0 mt-auto max-h-[90dvh] w-full max-w-none animate-sheet-in rounded-t-xl sm:m-auto sm:w-[90vw] sm:animate-toast-in sm:rounded-xl"
          : "m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md animate-toast-in rounded-xl",
      )}
    >
      <div className={cn("relative flex flex-col gap-2", title && "p-6 sm:p-8")}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={cn(
            "absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-surface text-text-muted transition-colors hover:bg-sage-light hover:text-text",
            focusRing,
            closeClassName,
          )}
        >
          <X aria-hidden="true" className="size-5" />
        </button>
        {title && (
          <h2 id={titleId} className="pr-8 text-2xl">
            {title}
          </h2>
        )}
        {description && (
          <p id={descId} className="text-text-muted">
            {description}
          </p>
        )}
        {children}
      </div>
    </dialog>
  );
}
