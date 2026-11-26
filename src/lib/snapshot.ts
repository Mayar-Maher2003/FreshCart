// Plain types and helpers shared by server and client code.
// (store.ts uses React hooks, so Server Components import from here instead.)

import type { Product } from "./types";

export type ProductSnapshot = {
  productId: string;
  title: string;
  image: string;
  price: number;
  priceAfterDiscount?: number;
  stock: number;
};

export function toSnapshot(p: Pick<Product, "_id" | "title" | "imageCover" | "price" | "priceAfterDiscount" | "quantity">): ProductSnapshot {
  return {
    productId: p._id,
    title: p.title,
    image: p.imageCover,
    price: p.price,
    priceAfterDiscount: p.priceAfterDiscount,
    stock: p.quantity,
  };
}

/** The price the customer actually pays for one unit. */
export function unitPrice(item: Pick<ProductSnapshot, "price" | "priceAfterDiscount">) {
  const { price, priceAfterDiscount } = item;
  return priceAfterDiscount !== undefined && priceAfterDiscount < price ? priceAfterDiscount : price;
}


export type CartItem = ProductSnapshot & { quantity: number };
export type WishlistItem = ProductSnapshot;
