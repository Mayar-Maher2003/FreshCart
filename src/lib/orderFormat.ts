// Display helpers for orders (success page + /orders). Server-safe.

import type { Order } from "./types";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Cairo",
});

/** "26 Nov 2026" */
export function orderDate(order: Pick<Order, "createdAt">) {
  return dateFormat.format(new Date(order.createdAt));
}

export function paymentLabel(order: Pick<Order, "paymentMethodType" | "isPaid">) {
  if (order.paymentMethodType === "card") return order.isPaid ? "Paid by card" : "Card";
  return "Cash on delivery";
}

/** "12 Nile St, Apt 4 · Cairo · 01012345678" (only the parts that exist) */
export function addressLine(order: Pick<Order, "shippingAddress">) {
  const a = order.shippingAddress ?? {};
  return [a.details, a.city, a.phone].filter(Boolean).join(" · ");
}

/** Items only (the API's totalOrderPrice adds shipping + tax on top). */
export function itemsSubtotal(order: Pick<Order, "cartItems">) {
  return order.cartItems.reduce((sum, item) => sum + item.price * item.count, 0);
}
