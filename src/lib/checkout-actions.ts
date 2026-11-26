"use server";

// Placing orders. Runs on the server with the token from the httpOnly cookie.
// API details: see lib/orders.ts.

import { headers } from "next/headers";
import { apiRequest, ApiError } from "./api";
import { fetchServerCart } from "./orders";
import { requireToken } from "./session";
import type { Address } from "./types";
import { normalizePhone, validateAddress, type FieldErrors } from "./validation";

export type NewAddress = { city: string; details: string; phone: string; save: boolean };

export type PlaceOrderInput = {
  method: "cash" | "card";
  address: { kind: "saved"; id: string } | ({ kind: "new" } & NewAddress);
  /** The total the customer saw. The order is only placed if the cart still costs exactly this. */
  expectedTotal: number;
};

export type PlaceOrderResult =
  | { ok: true; kind: "cash"; orderId: number }
  | { ok: true; kind: "card"; url: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: FieldErrors;
      /** The cart changed (or is empty): reload checkout to show the new total. */
      cartChanged?: boolean;
      unauthorized?: boolean;
    };

/** Where Stripe sends the customer back to. The API appends /allorders (success) and /cart (cancel). */
async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function saveAddress(token: string, address: { city: string; details: string; phone: string }) {
  try {
    const { data: existing } = await apiRequest<{ data: Address[] }>("/addresses", { token });
    const same = existing?.some(
      (a) => a.city.trim() === address.city && a.details.trim() === address.details && normalizePhone(a.phone) === address.phone,
    );
    if (same) return;
    await apiRequest("/addresses", { method: "POST", body: { name: address.details.slice(0, 40), ...address }, token });
  } catch {
    // Saving is a convenience: never block the order because of it.
  }
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  try {
    const token = await requireToken();

    // 1. The delivery address.
    let shippingAddress: { city: string; details: string; phone: string };
    if (input.address.kind === "saved") {
      const savedId = input.address.id;
      const { data: saved } = await apiRequest<{ data: Address[] }>("/addresses", { token });
      const match = saved?.find((a) => a._id === savedId);
      if (!match) return { ok: false, error: "That address is no longer saved. Please choose another one." };
      shippingAddress = { city: match.city, details: match.details, phone: match.phone };
    } else {
      const fieldErrors = validateAddress(input.address);
      if (Object.keys(fieldErrors).length > 0) {
        return { ok: false, error: "Please check the delivery address.", fieldErrors };
      }
      shippingAddress = {
        city: input.address.city.trim(),
        details: input.address.details.trim(),
        phone: normalizePhone(input.address.phone)!,
      };
    }

    // 2. The cart must still cost exactly what the customer saw.
    const cart = await fetchServerCart(token);
    if (!cart || cart.data.products.length === 0) {
      return { ok: false, error: "Your cart is empty.", cartChanged: true };
    }
    if (cart.data.totalCartPrice !== input.expectedTotal) {
      return { ok: false, error: "Your cart changed. Please check the updated total, then place your order.", cartChanged: true };
    }
    const cartId = cart.data._id;

    // 3. Save the new address for next time (if asked). Never blocks the order.
    if (input.address.kind === "new" && input.address.save) await saveAddress(token, shippingAddress);

    // 4. Place it.
    if (input.method === "cash") {
      // v1 on purpose: no delivery fee or tax (v2 adds 120 EGP).
      const res = await apiRequest<{ data: { id: number } }>(`/orders/${encodeURIComponent(cartId)}`, {
        method: "POST",
        body: { shippingAddress },
        token,
      });
      return { ok: true, kind: "cash", orderId: res.data.id };
    }

    const res = await apiRequest<{ session?: { url?: string } }>(`/orders/checkout-session/${encodeURIComponent(cartId)}`, {
      method: "POST",
      params: { url: await siteOrigin() },
      body: { shippingAddress },
      token,
    });
    const url = res.session?.url;
    if (!url || !url.startsWith("https://checkout.stripe.com/")) {
      return { ok: false, error: "We couldn't open the payment page. Please try again." };
    }
    return { ok: true, kind: "card", url };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { ok: false, error: "Please log in again to place your order.", unauthorized: true };
    }
    if (error instanceof ApiError && error.status === 503) {
      return { ok: false, error: "We couldn't reach the store. Please check your connection and try again." };
    }
    return { ok: false, error: "We couldn't place your order. Nothing was charged. Please try again." };
  }
}
