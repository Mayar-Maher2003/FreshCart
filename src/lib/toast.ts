// One calm toast at a time. Call showToast() from anywhere on the client.

import { useSyncExternalStore } from "react";

export type Toast = {
  id: number;
  message: string;
  action?: { label: string; href: string };
};

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function showToast(message: string, action?: Toast["action"], duration = 3000) {
  current = { id: Date.now(), message, action };
  notify();
  clearTimeout(timer);
  timer = setTimeout(dismissToast, duration);
}

export function dismissToast() {
  clearTimeout(timer);
  current = null;
  notify();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useToast() {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

const viewCart = { label: "View cart", href: "/cart" };

/** Standard feedback for the result of adding to the cart. */
export function toastForAdd(result: { status: string; quantity?: number }) {
  if (result.status === "out-of-stock") showToast("This item is out of stock");
  else if (result.status === "capped") showToast(`Only ${result.quantity} available. Your cart has ${result.quantity}.`, viewCart);
  else showToast("Added to cart", viewCart);
}
