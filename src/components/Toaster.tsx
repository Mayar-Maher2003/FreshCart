"use client";

import Link from "next/link";
import { CheckCircle2, X } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";
import { dismissToast, useToast } from "@/lib/toast";

/** Bottom-center on mobile (above the product sticky bar), bottom-right on desktop. */
export default function Toaster() {
  const toast = useToast();

  return (
    <div
      aria-live="polite"
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-6 lg:justify-end lg:px-6"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-center gap-3 rounded-lg bg-primary py-2.5 pl-4 pr-2 text-sm text-on-primary shadow-lg"
        >
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
          <p className="flex-1">{toast.message}</p>
          {toast.action && (
            <Link
              href={toast.action.href}
              onClick={dismissToast}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 font-semibold underline-offset-4 hover:underline",
                "outline-none focus-visible:ring-2 focus-visible:ring-on-primary",
              )}
            >
              {toast.action.label}
            </Link>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss"
            className={cn("shrink-0 rounded-full p-1.5 opacity-80 hover:opacity-100", focusRing, "focus-visible:ring-on-primary")}
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
