// Text search rules, shared by /products (getProducts) and the header's
// instant search, so both always find the same products. Server-safe.

import type { Product } from "./types";

/** Lowercased text a product is searched by: title, description, brand, category, subcategories. */
export function searchText(p: Pick<Product, "title" | "description" | "brand" | "category" | "subcategory">) {
  return [p.title, p.description, p.brand?.name, p.category?.name, ...(p.subcategory ?? []).map((s) => s.name)]
    .join(" ")
    .toLowerCase();
}

export const normalizeTerm = (term: string) => term.trim().toLowerCase();

/** A small product row for the instant search (the whole catalog is sent once). */
export type SearchItem = {
  id: string;
  title: string;
  image: string;
  category?: string;
  price: number;
  priceAfterDiscount?: number;
  /** searchText(); matched with includes(), like getProducts. */
  text: string;
};

export function toSearchItem(p: Product): SearchItem {
  return {
    id: p._id,
    title: p.title,
    image: p.imageCover,
    category: p.category?.name,
    price: p.price,
    priceAfterDiscount: p.priceAfterDiscount,
    text: searchText(p),
  };
}

/** Matches for `term`, title matches first (then catalog order). */
export function searchItems(items: SearchItem[], term: string, limit: number) {
  const t = normalizeTerm(term);
  if (!t) return [];
  const matches = items.filter((i) => i.text.includes(t));
  const inTitle = matches.filter((i) => i.title.toLowerCase().includes(t));
  const rest = matches.filter((i) => !i.title.toLowerCase().includes(t));
  return [...inTitle, ...rest].slice(0, limit);
}
