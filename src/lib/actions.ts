"use server";

import { getProduct, getSearchIndex, isValidId } from "./api";
import type { SearchItem } from "./search";

/** The catalog as small search rows (cached). The header search loads it once, then filters locally. */
export async function loadSearchIndex(): Promise<SearchItem[]> {
  return getSearchIndex();
}
import type { Product } from "./types";

/**
 * Fresh product data for the cart and wishlist pages. Uses the cached
 * getProduct, so it's cheap. null = the product no longer exists.
 */
export async function getProductsByIds(ids: string[]): Promise<Record<string, Product | null>> {
  const unique = [...new Set(ids)].filter(isValidId).slice(0, 100);

  const entries = await Promise.all(
    unique.map(async (id) => {
      const product = await getProduct(id);
      if (!product) return [id, null] as const;
      // Reviews aren't needed here; leave them out to keep the payload small.
      return [id, { ...product, reviews: undefined } as Product] as const;
    }),
  );
  return Object.fromEntries(entries);
}
