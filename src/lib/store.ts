// Cart + wishlist + session state. ALL cart/wishlist logic lives here; the UI
// only uses the functions and hooks below.
//
// Two storage modes behind the same functions:
//   local   - guests: localStorage (survives refresh, syncs across tabs)
//   account - logged in: in-memory copy, updated optimistically, confirmed by
//             Server Actions (the token never reaches the browser)
// Logging in merges the guest data into the account (syncGuestData), then
// clears the local copy, keeping only items that failed to sync.

import { useSyncExternalStore } from "react";
import {
  clearServerCart,
  getAccountData,
  removeCartItem,
  setCartQuantity,
  syncGuestData,
  addWishlistItem,
  removeWishlistItem,
  type ActionResult,
} from "./account-actions";
import { getProductsByIds } from "./actions";
import { signOutAction } from "./auth-actions";
import { toSnapshot, unitPrice, type CartItem, type ProductSnapshot, type WishlistItem } from "./snapshot";
import { showToast } from "./toast";

export { toSnapshot, unitPrice, type CartItem, type ProductSnapshot, type WishlistItem };

/* -------------------------------- Types -------------------------------- */

export type AddResult =
  | { status: "added"; quantity: number }
  | { status: "capped"; quantity: number } // hit the stock limit
  | { status: "out-of-stock" };

/** What changed for one item after refreshing from the API. */
export type ItemChange = {
  unavailable?: boolean;
  priceChanged?: { from: number; to: number };
  quantityCapped?: number;
};

export type Session = { status: "unknown" } | { status: "guest" } | { status: "user"; name: string };

type Listener = () => void;
const EMPTY: never[] = [];

/* ------------------------------ Local adapter ------------------------------ */
// The only code that touches localStorage.

function createPersistentList<T>(key: string, isValid: (value: unknown) => value is T) {
  let cache: T[] | null = null;
  const listeners = new Set<Listener>();

  function read(): T[] {
    if (cache) return cache;
    if (typeof window === "undefined") return EMPTY as T[];
    try {
      const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
      cache = Array.isArray(parsed) ? parsed.filter(isValid) : [];
    } catch {
      cache = [];
    }
    return cache;
  }

  function write(items: T[]) {
    cache = items;
    try {
      window.localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Storage full or blocked: keep working in memory for this visit.
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: Listener) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) {
        cache = null; // another tab changed it
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  return { read, write, subscribe };
}

/* ------------------------------ Collections ------------------------------ */

let mode: "local" | "account" = "local";

/** One list with a local copy and an account copy; `get()` returns the active one. */
function createCollection<T>(key: string, isValid: (value: unknown) => value is T) {
  const local = createPersistentList(key, isValid);
  let account: T[] = EMPTY;
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((l) => l());

  return {
    local,
    get: (): T[] => (mode === "account" ? account : local.read()),
    setAccount(items: T[]) {
      account = items;
      notify();
    },
    /** Write to whichever copy is active. */
    set(items: T[]) {
      if (mode === "account") this.setAccount(items);
      else local.write(items);
    },
    notify,
    subscribe(listener: Listener) {
      listeners.add(listener);
      const unsubscribe = local.subscribe(listener);
      return () => {
        listeners.delete(listener);
        unsubscribe();
      };
    },
  };
}

function isSnapshot(v: unknown): v is ProductSnapshot {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.productId === "string" &&
    typeof o.title === "string" &&
    typeof o.image === "string" &&
    typeof o.price === "number" &&
    typeof o.stock === "number" &&
    (o.priceAfterDiscount === undefined || typeof o.priceAfterDiscount === "number")
  );
}

function isCartItem(v: unknown): v is CartItem {
  return isSnapshot(v) && typeof (v as CartItem).quantity === "number" && (v as CartItem).quantity > 0;
}

const cart = createCollection<CartItem>("freshcart:cart:v1", isCartItem);
const wishlist = createCollection<WishlistItem>("freshcart:wishlist:v1", isSnapshot);

/* ---------------------------- Account requests ---------------------------- */
// Cart requests run one at a time so quick clicks can't apply out of order.
// Only the newest server answer is applied; a failure reloads the truth.

let queue: Promise<unknown> = Promise.resolve();
let latestOp = 0;
let serverCartIds = new Set<string>();

function applyServerCart(items: CartItem[]) {
  serverCartIds = new Set(items.map((i) => i.productId));
  cart.setAccount(items);
}

function runCartRequest(request: () => Promise<ActionResult<CartItem[]>>) {
  const op = ++latestOp;
  queue = queue.then(async () => {
    if (mode !== "account") return;
    const result = await request().catch(() => null);
    if (result?.ok) {
      if (op === latestOp) applyServerCart(result.data);
      else serverCartIds = new Set(result.data.map((i) => i.productId));
      return;
    }
    if (result && !result.ok && result.unauthorized) return endSession(false);
    showToast("Couldn't update your cart", { kind: "error", srText: "Please try again." });
    await reloadAccount();
  });
}

async function reloadAccount() {
  const result = await getAccountData().catch(() => null);
  if (mode !== "account") return;
  if (result?.ok) {
    applyServerCart(result.data.cart);
    wishlist.setAccount(result.data.wishlist);
  } else if (result && !result.ok && result.unauthorized) {
    await endSession(false);
  }
}

/* ------------------------------- Helpers ------------------------------- */

/**
 * Delivery is free: the orders we create (v1 cash order, card checkout
 * session) charge no shipping or tax. Keep this in line with checkout.
 */
export function cartTotals(items: CartItem[]) {
  const subtotal = items.reduce((sum, item) => sum + unitPrice(item) * item.quantity, 0);
  return { subtotal, delivery: 0, total: subtotal };
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/* --------------------------------- Cart --------------------------------- */

export function getItems(): CartItem[] {
  return cart.get();
}

/** Adds `quantity` (merging with what's already there), capped at stock. */
export function add(snapshot: ProductSnapshot, quantity = 1): AddResult {
  if (snapshot.stock <= 0) return { status: "out-of-stock" };

  const items = getItems();
  const existing = items.find((i) => i.productId === snapshot.productId);
  const wanted = (existing?.quantity ?? 0) + Math.max(1, Math.floor(quantity));
  const next = Math.min(wanted, snapshot.stock);

  // The account cart charges the full price (the API ignores discounts),
  // so the optimistic line matches what the server will return.
  const line: CartItem =
    mode === "account"
      ? { ...snapshot, priceAfterDiscount: undefined, price: existing?.price ?? snapshot.price, quantity: next }
      : { ...snapshot, quantity: next };

  cart.set(existing ? items.map((i) => (i.productId === snapshot.productId ? line : i)) : [line, ...items]);
  if (mode === "account") {
    runCartRequest(() => setCartQuantity(snapshot.productId, next, serverCartIds.has(snapshot.productId)));
  }
  return next < wanted ? { status: "capped", quantity: next } : { status: "added", quantity: next };
}

export function remove(productId: string) {
  cart.set(getItems().filter((i) => i.productId !== productId));
  if (mode === "account") runCartRequest(() => removeCartItem(productId));
}

/** Sets an exact quantity, kept between 1 and stock. */
export function updateQuantity(productId: string, quantity: number) {
  const item = getItems().find((i) => i.productId === productId);
  if (!item) return;
  const next = clamp(Math.floor(quantity), 1, Math.max(1, item.stock));
  cart.set(getItems().map((i) => (i.productId === productId ? { ...i, quantity: next } : i)));
  if (mode === "account") runCartRequest(() => setCartQuantity(productId, next, serverCartIds.has(productId)));
}

export function clear() {
  cart.set([]);
  if (mode === "account") runCartRequest(() => clearServerCart());
}

/**
 * Refresh prices and stock so the cart is never stale. Guests: compare the
 * saved snapshot with fresh product data and report changes. Account: reload
 * the server cart (it's the source of truth).
 */
export async function refreshCartData(): Promise<Record<string, ItemChange>> {
  if (mode === "account") {
    await reloadAccount();
    return {};
  }
  const ids = getItems().map((i) => i.productId);
  if (ids.length === 0) return {};
  const fresh = await getProductsByIds(ids);
  if (mode !== "local") return {};

  const changes: Record<string, ItemChange> = {};
  const items = getItems().map((item) => {
    if (!(item.productId in fresh)) return item;
    const product = fresh[item.productId];
    if (!product) {
      changes[item.productId] = { unavailable: true };
      return item;
    }
    const snapshot = toSnapshot(product);
    const change: ItemChange = {};
    const before = unitPrice(item);
    const after = unitPrice(snapshot);
    if (before !== after) change.priceChanged = { from: before, to: after };

    let quantity = item.quantity;
    if (snapshot.stock <= 0) change.unavailable = true;
    else if (quantity > snapshot.stock) {
      quantity = snapshot.stock;
      change.quantityCapped = quantity;
    }
    if (Object.keys(change).length > 0) changes[item.productId] = change;
    return { ...snapshot, quantity };
  });
  cart.local.write(items);
  return changes;
}

/* ------------------------------- Wishlist ------------------------------- */

export function getWishlist(): WishlistItem[] {
  return wishlist.get();
}

export function isInWishlist(productId: string) {
  return getWishlist().some((i) => i.productId === productId);
}

/** Adds or removes. Returns true when the product is now saved. */
export function toggleWishlist(snapshot: ProductSnapshot): boolean {
  if (isInWishlist(snapshot.productId)) {
    removeFromWishlist(snapshot.productId);
    return false;
  }
  const before = getWishlist();
  wishlist.set([snapshot, ...before]);
  if (mode === "account") {
    void addWishlistItem(snapshot.productId).then((r) => {
      if (!r.ok) void rollbackWishlist(before, r.unauthorized);
    });
  }
  return true;
}

export function removeFromWishlist(productId: string) {
  const before = getWishlist();
  wishlist.set(before.filter((i) => i.productId !== productId));
  if (mode === "account") {
    void removeWishlistItem(productId).then((r) => {
      if (!r.ok) void rollbackWishlist(before, r.unauthorized);
    });
  }
}

function rollbackWishlist(before: WishlistItem[], unauthorized?: boolean) {
  if (unauthorized) return endSession(false);
  if (mode === "account") wishlist.setAccount(before);
  showToast("Couldn't update your wishlist", { kind: "error", srText: "Please try again." });
}

/* -------------------------------- Session -------------------------------- */

let session: Session = { status: "unknown" };
const sessionListeners = new Set<Listener>();
let pendingWelcome: { kind: "login" | "signup"; name: string } | null = null;

function setSession(next: Session) {
  session = next;
  sessionListeners.forEach((l) => l());
}

/** Call right after a successful login/signup, before navigating. */
export function startSession(name: string, kind: "login" | "signup") {
  pendingWelcome = { kind, name };
  applySession({ name });
}

/**
 * Called with the server-verified session on every page load (SessionSync).
 * Switches storage mode and merges guest data on login.
 */
export function applySession(user: { name: string } | null, invalidToken = false) {
  if (invalidToken) {
    // Expired or rejected token: clear the cookie quietly.
    void endSession(false);
    return;
  }
  if (!user) {
    if (session.status === "user") void endSession(false);
    else if (session.status === "unknown") setSession({ status: "guest" });
    return;
  }
  if (session.status === "user") return; // already active
  setSession({ status: "user", name: user.name });
  void activateAccount(user.name);
}

async function activateAccount(name: string) {
  mode = "account";
  latestOp++; // ignore anything still in flight from before
  cart.notify();
  wishlist.notify();

  const localCart = cart.local.read();
  const localWishlist = wishlist.local.read();
  const welcome = pendingWelcome;
  pendingWelcome = null;

  if (localCart.length === 0 && localWishlist.length === 0) {
    await reloadAccount();
    if (welcome) showToast(welcomeText(welcome.kind, name), { kind: "success", srText: "Your cart is saved." });
    return;
  }

  const result = await syncGuestData(
    localCart.map(({ productId, quantity }) => ({ productId, quantity })),
    localWishlist.map((i) => i.productId),
  ).catch(() => null);
  if (mode !== "account") return;

  if (!result?.ok) {
    if (result?.unauthorized) return endSession(false);
    // Nothing is lost: local copies stay and we try again on the next visit.
    await reloadAccount();
    showToast("Couldn't save your cart yet", { kind: "error", srText: "We'll try again on your next visit." });
    return;
  }

  const { cart: serverCart, wishlist: serverWishlist, failedCart, failedWishlist, unavailable } = result.data;
  applyServerCart(serverCart);
  wishlist.setAccount(serverWishlist);

  // Keep only what failed; it's retried on the next page load.
  cart.local.write(localCart.filter((i) => failedCart.includes(i.productId)));
  wishlist.local.write(localWishlist.filter((i) => failedWishlist.includes(i.productId)));

  if (failedCart.length || failedWishlist.length) {
    showToast("Some items weren't saved yet", { kind: "error", srText: "We'll try again on your next visit." });
  } else if (unavailable.length) {
    if (welcome) showToast(welcomeText(welcome.kind, name), { kind: "success", srText: "Your cart is saved." });
    showToast(unavailable.length === 1 ? "1 item was out of stock" : `${unavailable.length} items were out of stock`, {
      kind: "info",
      srText: "and wasn't added to your cart.",
      action: { label: "View cart", href: "/cart" },
      duration: 5000,
    });
  } else if (welcome) {
    showToast(welcomeText(welcome.kind, name), { kind: "success", srText: "Your cart is saved." });
  }
}

/** Short pill label: "Welcome back, Sara". */
function welcomeText(kind: "login" | "signup", name: string) {
  const first = name.split(" ")[0];
  return kind === "signup" ? `Welcome, ${first}` : `Welcome back, ${first}`;
}

/**
 * Back to guest mode. `explicit` = the user clicked "Log out": clear the
 * cookie, start with an empty cart, and say so. Otherwise it's a quiet logout
 * (expired or invalid token).
 */
async function endSession(explicit: boolean) {
  mode = "local";
  latestOp++;
  serverCartIds = new Set();
  cart.setAccount(EMPTY);
  wishlist.setAccount(EMPTY);
  if (explicit) {
    cart.local.write([]);
    wishlist.local.write([]);
  }
  setSession({ status: "guest" });
  await signOutAction().catch(() => {});
  if (explicit) showToast("You've been logged out", { kind: "success" });
}

export function logOut() {
  return endSession(true);
}

/* -------------------------------- Hooks -------------------------------- */
// The server snapshot is always empty, so server HTML and the first client
// render match; real data appears right after hydration.

const serverEmpty = () => EMPTY;
// Stable subscribe functions (a new function each render would resubscribe).
const subscribeCart = (l: Listener) => cart.subscribe(l);
const subscribeWishlist = (l: Listener) => wishlist.subscribe(l);

export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribeCart, cart.get, serverEmpty);
}

export function useCartCount(): number {
  return useCart().reduce((sum, i) => sum + i.quantity, 0);
}

export function useWishlist(): WishlistItem[] {
  return useSyncExternalStore(subscribeWishlist, wishlist.get, serverEmpty);
}

export function useIsWishlisted(productId: string): boolean {
  return useWishlist().some((i) => i.productId === productId);
}

const subscribeSession = (l: Listener) => {
  sessionListeners.add(l);
  return () => sessionListeners.delete(l);
};
const unknownSession: Session = { status: "unknown" };

export function useSession(): Session {
  return useSyncExternalStore(subscribeSession, () => session, () => unknownSession);
}

const noopSubscribe = () => () => {};

/** False on the server and during hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
