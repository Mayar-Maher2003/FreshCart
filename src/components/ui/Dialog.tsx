"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/cn";
import { getLenis } from "@/lib/motion";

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
 * Locks page scroll while a dialog is open (and pauses smooth scrolling).
 * The scrollbar's width is added as padding so the page doesn't shift
 * sideways when it disappears.
 */
function lockPageScroll() {
  const html = document.documentElement;
  const scrollbar = window.innerWidth - html.clientWidth;
  const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
  getLenis()?.stop();
  html.style.overflow = "hidden";
  if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`;
  return () => {
    html.style.overflow = prev.overflow;
    html.style.paddingRight = prev.paddingRight;
    getLenis()?.start();
  };
}

/** Longest close animation + margin; closes anyway if `animationend` never fires. */
const CLOSE_FALLBACK_MS = 450;

/**
 * Modal built on the native <dialog>: focus trap, Escape, and focus returning
 * to the button that opened it all come for free.
 * Opens with a soft fade/lift (a slide-up sheet on mobile) and closes with
 * the reverse: `data-closing` plays the exit animation, then the dialog
 * really closes.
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

    if (open) {
      delete dialog.dataset.closing; // reopened mid-close
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (!dialog.open) return;

    // Play the exit animation, then close for real.
    dialog.dataset.closing = "";
    const finish = () => {
      delete dialog.dataset.closing;
      dialog.close();
    };
    const onEnd = (e: AnimationEvent) => {
      if (e.target === dialog && !e.pseudoElement && e.animationName.endsWith("-out")) finish();
    };
    dialog.addEventListener("animationend", onEnd);
    const timer = setTimeout(finish, CLOSE_FALLBACK_MS);
    return () => {
      dialog.removeEventListener("animationend", onEnd);
      clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (open) return lockPageScroll();
  }, [open]);

  // Effects disconnecting (unmount, the route hidden by Cache Components, or
  // React's dev Strict Mode check right after mount): close the native dialog
  // so a hidden modal can't keep the page inert. Quietly: this isn't the user
  // closing it, so the parent's `open` must not change. When effects
  // reconnect, the effect above re-opens it from `open`.
  const quietClose = useRef(false);
  useEffect(() => {
    const dialog = ref.current;
    return () => {
      if (!dialog?.open) return;
      quietClose.current = true;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={() => {
        // The native "close" event fires after any close; only report real ones.
        if (quietClose.current) {
          quietClose.current = false;
          return;
        }
        onClose();
      }}
      // Escape: close through the same animated path as the close button.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Click on the backdrop closes it.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby={title ? titleId : labelledBy}
      aria-describedby={description ? descId : undefined}
      // Inner scrolling stays native while smooth scrolling is paused.
      data-lenis-prevent
      className={cn(
        // theme-dark: dialogs are always dark, even when mounted inside a light card.
        "theme-dark overflow-y-auto overscroll-contain bg-surface p-0 text-text shadow-lg ring-1 ring-glass-border backdrop:bg-ink/70",
        "backdrop:animate-fade-in data-closing:backdrop:animate-fade-out",
        size === "lg" ? "sm:max-w-[880px]" : "sm:max-w-md",
        sheet
          ? // Mobile: full-width sheet pinned to the bottom. sm+: centered.
            "mx-0 mb-0 mt-auto max-h-[90dvh] w-full max-w-none animate-sheet-in rounded-t-xl data-closing:animate-sheet-out sm:m-auto sm:w-[90vw] sm:animate-dialog-in sm:rounded-xl sm:data-closing:animate-dialog-out"
          : "m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md animate-dialog-in rounded-xl data-closing:animate-dialog-out",
      )}
    >
      <div className={cn("relative flex flex-col gap-2", title && "p-6 sm:p-8")}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={cn(
            "absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-surface text-text-muted transition-ui hover:bg-sage-light hover:text-text",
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
