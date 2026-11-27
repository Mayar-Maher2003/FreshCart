// Calm pill pop-ups that stack (newest on top). Call showToast() from anywhere on the client.

import { useSyncExternalStore } from "react";
import type { ProductSnapshot } from "./snapshot";

export type ToastKind = "cart" | "wishlist" | "success" | "info" | "error";

export type Toast = {
  id: number;
  kind: ToastKind;
  /** Short bold label, e.g. "Added to cart". */
  title: string;
  /** Read right after the title by screen readers only (the pill stays short), e.g. the product name. */
  srText?: string;
  /** Product thumbnail in the pill's small circle (cart, saved to wishlist). */
  image?: string;
  /** Small text link, e.g. "View cart". */
  action?: { label: string; href: string };
  /** ms before it closes on its own (paused while hovered or focused). */
  duration: number;
  /** Playing the exit animation; removed right after. */
  leaving?: boolean;
};

export type ToastOptions = Partial<Omit<Toast, "id" | "title" | "leaving">>;

const DURATION = 2500;
const ERROR_DURATION = 4000;
const MAX_VISIBLE = 3;
/** Slide out (260ms) + the gap closing (globals.css "Pop-ups"). */
export const TOAST_EXIT_MS = 420;

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const set = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((l) => l());
};

const sameAs = (a: Toast, b: Omit<Toast, "id">) => a.kind === b.kind && a.title === b.title && a.image === b.image;

export function showToast(title: string, options: ToastOptions = {}) {
  const kind = options.kind ?? "info";
  const toast: Toast = {
    duration: kind === "error" ? ERROR_DURATION : DURATION,
    ...options,
    kind,
    title,
    id: nextId++,
  };
  // The same message again (e.g. quick repeated adds) replaces the old one.
  toasts.filter((t) => !t.leaving && sameAs(t, toast)).forEach((t) => dismissToast(t.id));
  set([toast, ...toasts]);
  // Keep the stack short: the oldest leaves.
  toasts
    .filter((t) => !t.leaving)
    .slice(MAX_VISIBLE)
    .forEach((t) => dismissToast(t.id));
}

/** Slides the pop-up out, then removes it. Its timer lives in <Toaster>. */
export function dismissToast(id: number) {
  const toast = toasts.find((t) => t.id === id);
  if (!toast || toast.leaving) return;
  set(toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), TOAST_EXIT_MS);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: Toast[] = [];

export function useToasts() {
  return useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
}

const viewCart = { label: "View cart", href: "/cart" };

/** The "Added to cart" pill. */
export function toastAdded(snapshot: ProductSnapshot) {
  showToast("Added to cart", { kind: "cart", srText: snapshot.title, image: snapshot.image, action: viewCart });
}

/** Feedback when an add didn't go through as asked (out of stock or capped). */
export function toastForAddLimit(result: { status: string; quantity?: number }) {
  if (result.status === "out-of-stock") showToast("Out of stock", { kind: "error" });
  else if (result.status === "capped") showToast(`Only ${result.quantity} available`, { kind: "info", action: viewCart });
}

export function toastWishlist(snapshot: ProductSnapshot, saved: boolean) {
  if (saved) {
    showToast("Saved to wishlist", {
      kind: "wishlist",
      srText: snapshot.title,
      image: snapshot.image,
      action: { label: "View wishlist", href: "/wishlist" },
    });
  } else {
    showToast("Removed", { kind: "wishlist", srText: "from wishlist" });
  }
}
