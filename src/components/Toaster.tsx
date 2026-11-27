"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Heart, Info, ShoppingCart, X, type LucideIcon } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";
import { useHydrated } from "@/lib/store";
import { dismissToast, useToasts, type Toast, type ToastKind } from "@/lib/toast";

const ICONS: Record<ToastKind, LucideIcon> = {
  cart: ShoppingCart,
  wishlist: Heart,
  success: CircleCheck,
  info: Info,
  error: CircleAlert,
};

/* ------------------------------------------------------------------------- */
/* While a modal (Quick View) is open, everything outside it is inert. The   */
/* stack then renders inside that dialog, so the pills stay clickable.       */
/* ------------------------------------------------------------------------- */

function getModal(): HTMLDialogElement | null {
  try {
    return document.querySelector("dialog:modal");
  } catch {
    return document.querySelector("dialog[open]"); // no :modal support
  }
}

function subscribeModal(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  return () => observer.disconnect();
}

const useModal = () => useSyncExternalStore(subscribeModal, getModal, () => null);

/* Kept outside React state so a pill that moves into or out of a dialog
   doesn't replay its entrance or restart its timer. */
const entered = new Set<number>();
const remaining = new Map<number, number>();

/* --------------------------------- Pill --------------------------------- */

function Pill({ toast }: { toast: Toast }) {
  const { id, kind, title, srText, image, action, duration, leaving } = toast;
  const [animateIn] = useState(() => !entered.has(id));
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const Icon = ICONS[kind];
  const error = kind === "error";

  useEffect(() => {
    entered.add(id);
  }, [id]);

  // Auto-dismiss; hover or focus pauses it, and it resumes where it left off.
  useEffect(() => {
    if (paused || leaving) return;
    const started = performance.now();
    const left = remaining.get(id) ?? duration;
    const timer = setTimeout(() => dismissToast(id), left);
    return () => {
      clearTimeout(timer);
      remaining.set(id, left - (performance.now() - started));
    };
  }, [paused, leaving, id, duration]);

  return (
    // The row grows and closes, so the rest of the stack shifts smoothly.
    <li
      className={cn(
        "grid transition-[grid-template-rows,padding-bottom] duration-(--duration-base) ease-out",
        leaving ? "grid-rows-[0fr] pb-0 delay-160 motion-reduce:delay-0" : "grid-rows-[1fr] pb-3",
        animateIn && !leaving && "animate-toast-row-in",
      )}
    >
      <div className="flex min-h-0 justify-center sm:justify-end">
        <div
          onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
          className={cn(
            "pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border-2 bg-surface py-1.5 pl-1.5 pr-1 text-sm text-text shadow-md ring-4",
            error ? "border-danger/45 ring-danger/10" : "border-primary/35 ring-sage-light",
            leaving
              ? "animate-toast-out-up sm:animate-toast-out-right"
              : animateIn && "animate-toast-in-down sm:animate-toast-in-right",
          )}
        >
          <span
            className={cn(
              "relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full",
              error ? "bg-danger/10 text-danger" : image ? "warm-glass" : "bg-sage-light text-primary",
            )}
          >
            {image ? (
              <Image src={image} alt="" fill sizes="28px" className="product-tone object-contain p-0.5 mix-blend-multiply" />
            ) : (
              <Icon aria-hidden="true" className="size-4" />
            )}
          </span>

          <p className="min-w-0 truncate font-semibold">
            {title}
            {srText && <span className="sr-only"> {srText}</span>}
          </p>

          {action && (
            <Link
              href={action.href}
              onClick={() => dismissToast(id)}
              className={cn(
                // Taller hit area than it looks.
                "-my-2 shrink-0 rounded-full px-1 py-2 font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-ui hover:decoration-primary",
                focusRing,
              )}
            >
              {action.label}
            </Link>
          )}

          <button
            type="button"
            onClick={() => dismissToast(id)}
            aria-label="Close"
            className={cn(
              "relative flex size-8 shrink-0 items-center justify-center rounded-full text-text-muted transition-ui hover:bg-sage-light hover:text-text",
              "before:absolute before:-inset-1.5 before:content-['']", // 44px tap target
              focusRing,
            )}
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

/* --------------------------------- Stack --------------------------------- */

function Stack({ toasts }: { toasts: Toast[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const newest = toasts[0]?.id;

  // A manual popover: in the top layer, above the page (or above the dialog it lives in).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.showPopover !== "function") return;
    try {
      el.showPopover();
    } catch {
      // Not supported: the fixed position + z-index still apply.
    }
  }, []);

  // Just under the sticky header.
  useLayoutEffect(() => {
    const header = document.querySelector("[data-site-header]")?.getBoundingClientRect();
    ref.current?.style.setProperty("--toast-top", `${Math.max(header?.bottom ?? 0, 0) + 12}px`);
  }, [newest]);

  return (
    <div
      ref={ref}
      popover="manual"
      className={cn(
        // Resets the popover defaults (centered, bordered, canvas background).
        "pointer-events-none fixed bottom-auto top-[var(--toast-top,5rem)] z-50 m-0 h-auto overflow-visible border-0 bg-transparent p-0 text-text",
        "inset-x-0 w-auto px-4 sm:left-auto sm:right-6 sm:w-max sm:max-w-[calc(100vw-3rem)] sm:px-0",
      )}
    >
      <ol aria-live="polite" aria-label="Notifications" className="flex flex-col">
        {toasts.map((t) => (
          <Pill key={t.id} toast={t} />
        ))}
      </ol>
    </div>
  );
}

/**
 * Pill pop-ups under the header: top-right on desktop (in from the right
 * edge), centered on mobile (down from the top edge). Newest on top.
 */
export default function Toaster() {
  const toasts = useToasts();
  const hydrated = useHydrated();
  const modal = useModal();

  // Forget pills that are gone.
  useEffect(() => {
    const ids = new Set(toasts.map((t) => t.id));
    entered.forEach((id) => !ids.has(id) && entered.delete(id));
    remaining.forEach((_, id) => !ids.has(id) && remaining.delete(id));
  }, [toasts]);

  if (!hydrated) return null;
  return createPortal(<Stack key={modal ? "modal" : "page"} toasts={toasts} />, modal ?? document.body);
}
