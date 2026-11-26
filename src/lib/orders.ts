// Server-only reads for checkout and orders (Server Components and Server
// Actions import this; never client code). Verified API behavior (Nov 2026):
//   GET  /cart                     populated lines; `price` = full price (discounts ignored)
//   POST /orders/:cartId           v1 cash order: tax 0, shipping 0 (v2 adds tax 20 + shipping 100)
//   POST /orders/checkout-session/:cartId?url=ORIGIN
//                                  Stripe session; returns to ORIGIN/allorders (fixed), cancel ORIGIN/cart
//   GET  /orders/user/:userId      the user's orders. PUBLIC in the API (no token
//                                  needed), so only ever call it with the verified session id.
//   GET  /users/:id                includes phone (and the password hash: pick phone only)
//   GET/POST /addresses            {name?, details, phone, city}

import { apiRequest, ApiError } from "./api";
import { requireToken } from "./session";
import type { Address, ApiCart, Order } from "./types";

export type CheckoutLine = {
  productId: string;
  title: string;
  image: string;
  /** Per unit, exactly what the API will charge. */
  price: number;
  quantity: number;
};

export type CheckoutData = {
  cartId: string;
  lines: CheckoutLine[];
  /** What the API will charge in total (items + 0 delivery + 0 tax). */
  total: number;
  /** Plain-language notes about changes made on load (stock). */
  notes: string[];
  addresses: Address[];
  phone: string;
};

export async function fetchServerCart(token: string): Promise<ApiCart | null> {
  try {
    return await apiRequest<ApiCart>("/cart", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null; // no cart yet
    throw error;
  }
}

/**
 * Brings the cart in line with current stock before checkout: sold-out or
 * deleted products are removed, quantities above stock are lowered.
 * Returns the notes to show; the caller re-reads the cart if anything changed.
 */
async function fixStock(token: string, cart: ApiCart): Promise<string[]> {
  const notes: string[] = [];
  for (const line of cart.data.products) {
    const product = line.product;
    if (!product) {
      // Deleted product: the line has no id we can address, so it can't be fixed here.
      notes.push("An item in your cart is no longer sold.");
      continue;
    }
    const stock = product.quantity ?? line.count;
    if (stock <= 0) {
      await apiRequest(`/cart/${product._id}`, { method: "DELETE", token });
      notes.push(`${product.title} is sold out, so we removed it.`);
    } else if (line.count > stock) {
      await apiRequest(`/cart/${product._id}`, { method: "PUT", body: { count: stock }, token });
      notes.push(`Only ${stock} left of ${product.title}. We updated the quantity.`);
    }
  }
  return notes;
}

function toLines(cart: ApiCart): CheckoutLine[] {
  return cart.data.products.flatMap((line) =>
    line.product
      ? [
          {
            productId: line.product._id,
            title: line.product.title,
            image: line.product.imageCover,
            price: line.price,
            quantity: line.count,
          },
        ]
      : [],
  );
}

async function fetchAddresses(token: string): Promise<Address[]> {
  const res = await apiRequest<{ data: Address[] }>("/addresses", { token });
  return res.data ?? [];
}

async function fetchPhone(token: string, userId: string): Promise<string> {
  if (!userId) return "";
  try {
    const res = await apiRequest<{ data: { phone?: string } }>(`/users/${encodeURIComponent(userId)}`, { token });
    return typeof res.data?.phone === "string" ? res.data.phone : "";
  } catch {
    return ""; // prefill is a convenience only
  }
}

/** Everything /checkout needs. `null` = the cart is empty. */
export async function loadCheckout(userId: string): Promise<CheckoutData | null> {
  const token = await requireToken();
  const [initial, addresses, phone] = await Promise.all([
    fetchServerCart(token),
    fetchAddresses(token).catch((): Address[] => []),
    fetchPhone(token, userId),
  ]);
  if (!initial || initial.data.products.length === 0) return null;

  const notes = await fixStock(token, initial);
  const cart = notes.length > 0 ? await fetchServerCart(token) : initial;
  if (!cart) return null;
  const lines = toLines(cart);
  if (lines.length === 0) return null;

  return { cartId: cart.data._id, lines, total: cart.data.totalCartPrice, notes, addresses, phone };
}

/** The user's orders, newest first. `userId` must come from the verified session. */
export async function getMyOrders(userId: string): Promise<Order[]> {
  if (!userId) throw new ApiError("We couldn't check your account. Please try again.", 503);
  const token = await requireToken();
  const orders = await apiRequest<Order[]>(`/orders/user/${encodeURIComponent(userId)}`, { token });
  return [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
