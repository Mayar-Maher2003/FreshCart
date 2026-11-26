"use server";

// Cart + wishlist for logged-in users. All calls run on the server with the
// token from the httpOnly cookie. Verified API behavior (Nov 2026):
//   POST /cart {productId}        adds ONE (or +1 if already there)
//   PUT  /cart/:id {count}        sets the count, does NOT check stock
//   GET  /cart                    populated products incl. stock (quantity);
//                                 404 "No cart exist" if never created
//   cart line `price`             full price; the API ignores priceAfterDiscount
//   POST /wishlist {productId}    adds; GET /wishlist returns full products

import { apiRequest, ApiError, getProduct, isValidId } from "./api";
import type { CartItem, WishlistItem } from "./snapshot";
import { toSnapshot } from "./snapshot";
import { requireToken } from "./session";
import type { Product } from "./types";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string; unauthorized?: boolean };

type ApiCartLine = {
  count: number;
  price: number;
  product: string | { _id: string; title: string; imageCover: string; quantity?: number };
};
type ApiCart = { data: { products: ApiCartLine[] } };

function fail(error: unknown): { ok: false; error: string; unauthorized?: boolean } {
  if (error instanceof ApiError && error.status === 401) {
    return { ok: false, error: "Please log in again.", unauthorized: true };
  }
  return { ok: false, error: "We couldn't update your account. Please try again." };
}

async function fetchCart(token: string): Promise<CartItem[]> {
  try {
    const res = await apiRequest<ApiCart>("/cart", { token });
    return res.data.products.flatMap((line) =>
      typeof line.product === "object"
        ? [
            {
              productId: line.product._id,
              title: line.product.title,
              image: line.product.imageCover,
              price: line.price, // what the server will charge
              stock: line.product.quantity ?? line.count,
              quantity: line.count,
            },
          ]
        : [],
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return []; // no cart yet
    throw error;
  }
}

async function fetchWishlist(token: string): Promise<WishlistItem[]> {
  const res = await apiRequest<{ data: Product[] }>("/wishlist", { token });
  return res.data.map(toSnapshot);
}

/** Stock from the (cached) product endpoint; null if the product is gone. */
async function stockOf(productId: string): Promise<number | null> {
  const product = await getProduct(productId);
  return product ? product.quantity : null;
}

/** Put a product in the server cart with an exact count (creating the line if needed). */
async function setLine(token: string, productId: string, count: number, alreadyInCart: boolean) {
  if (!alreadyInCart) {
    await apiRequest("/cart", { method: "POST", body: { productId }, token });
    if (count === 1) return;
  }
  await apiRequest(`/cart/${productId}`, { method: "PUT", body: { count }, token });
}

/* ------------------------------ Load ------------------------------ */

export async function getAccountData(): Promise<ActionResult<{ cart: CartItem[]; wishlist: WishlistItem[] }>> {
  try {
    const token = await requireToken();
    const [cart, wishlist] = await Promise.all([fetchCart(token), fetchWishlist(token)]);
    return { ok: true, data: { cart, wishlist } };
  } catch (error) {
    return fail(error);
  }
}

/* ------------------------------ Cart ------------------------------ */

/** Set an exact quantity (capped at stock). `inCart` = the line already exists on the server. */
export async function setCartQuantity(productId: string, quantity: number, inCart: boolean): Promise<ActionResult<CartItem[]>> {
  try {
    if (!isValidId(productId)) throw new ApiError("Invalid product", 400);
    const token = await requireToken();
    const stock = await stockOf(productId);
    if (!stock) throw new ApiError("Out of stock", 400);
    await setLine(token, productId, Math.min(Math.max(1, Math.floor(quantity)), stock), inCart);
    return { ok: true, data: await fetchCart(token) };
  } catch (error) {
    return fail(error);
  }
}

export async function removeCartItem(productId: string): Promise<ActionResult<CartItem[]>> {
  try {
    if (!isValidId(productId)) throw new ApiError("Invalid product", 400);
    const token = await requireToken();
    await apiRequest(`/cart/${productId}`, { method: "DELETE", token });
    return { ok: true, data: await fetchCart(token) };
  } catch (error) {
    return fail(error);
  }
}

export async function clearServerCart(): Promise<ActionResult<CartItem[]>> {
  try {
    const token = await requireToken();
    await apiRequest("/cart", { method: "DELETE", token });
    return { ok: true, data: [] };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { ok: true, data: [] };
    return fail(error);
  }
}

/* ---------------------------- Wishlist ---------------------------- */

export async function addWishlistItem(productId: string): Promise<ActionResult<null>> {
  try {
    if (!isValidId(productId)) throw new ApiError("Invalid product", 400);
    await apiRequest("/wishlist", { method: "POST", body: { productId }, token: await requireToken() });
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

export async function removeWishlistItem(productId: string): Promise<ActionResult<null>> {
  try {
    if (!isValidId(productId)) throw new ApiError("Invalid product", 400);
    await apiRequest(`/wishlist/${productId}`, { method: "DELETE", token: await requireToken() });
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

/* ------------------------------ Sync ------------------------------ */

export type SyncResult = {
  cart: CartItem[];
  wishlist: WishlistItem[];
  /** Couldn't be saved even after a retry: keep these locally. */
  failedCart: string[];
  failedWishlist: string[];
  /** Out of stock or no longer sold: not added (the UI says so). */
  unavailable: string[];
};

async function withRetry(task: () => Promise<void>): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await task();
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw error;
    }
  }
  return false;
}

/**
 * Merge the guest cart/wishlist into the account:
 * - cart: keep the higher of local vs server quantity, capped at stock
 * - wishlist: add anything the server doesn't have
 * Each item is retried once; failures are returned so nothing is lost.
 */
export async function syncGuestData(
  localCart: { productId: string; quantity: number }[],
  localWishlist: string[],
): Promise<ActionResult<SyncResult>> {
  try {
    const token = await requireToken();
    const [serverCart, serverWishlist] = await Promise.all([fetchCart(token), fetchWishlist(token)]);
    const serverCounts = new Map(serverCart.map((i) => [i.productId, i.quantity]));
    const serverWishIds = new Set(serverWishlist.map((i) => i.productId));

    const failedCart: string[] = [];
    const failedWishlist: string[] = [];
    const unavailable: string[] = [];

    // Sequential on purpose: the first POST creates the server cart.
    for (const { productId, quantity } of localCart) {
      if (!isValidId(productId)) continue;
      const stock = await stockOf(productId).catch(() => undefined);
      if (stock === undefined) {
        failedCart.push(productId);
        continue;
      }
      if (stock === null || stock <= 0) {
        unavailable.push(productId);
        continue;
      }
      const serverQty = serverCounts.get(productId);
      const target = Math.min(Math.max(quantity, serverQty ?? 0), stock);
      if (serverQty === target) continue;
      const ok = await withRetry(() => setLine(token, productId, target, serverQty !== undefined));
      if (!ok) failedCart.push(productId);
    }

    for (const productId of localWishlist) {
      if (!isValidId(productId) || serverWishIds.has(productId)) continue;
      const ok = await withRetry(async () => {
        await apiRequest("/wishlist", { method: "POST", body: { productId }, token });
      });
      if (!ok) failedWishlist.push(productId);
    }

    const [cart, wishlist] = await Promise.all([fetchCart(token), fetchWishlist(token)]);
    return { ok: true, data: { cart, wishlist, failedCart, failedWishlist, unavailable } };
  } catch (error) {
    return fail(error);
  }
}
