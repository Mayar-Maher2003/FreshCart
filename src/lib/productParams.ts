// /products filter state lives in the URL. This file parses it and builds links,
// so the page, filter chips and pagination all agree on one format.

import { SHOW_DISCOUNTS } from "./config";
import type { ProductSort } from "./types";

export type ProductFilters = {
  keyword?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  offers?: boolean;
  page?: number;
};

export type SearchParams = Record<string, string | string[] | undefined>;

/** 12 = full rows at 2, 3 and 4 columns. */
export const PAGE_SIZE = 12;

export const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "price", label: "Price: low to high" },
  { value: "-price", label: "Price: high to low" },
  { value: "-createdAt", label: "Newest" },
  { value: "-ratingsAverage", label: "Top rated" },
];

export const PRICE_RANGES: { label: string; min?: number; max?: number }[] = [
  { label: "Under 500", max: 500 },
  { label: "500 – 1,000", min: 500, max: 1000 },
  { label: "1,000 – 5,000", min: 1000, max: 5000 },
  { label: "5,000+", min: 5000 },
];

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

const toNumber = (value: string | undefined) => {
  if (value === undefined) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

export function parseFilters(params: SearchParams): ProductFilters {
  const sort = first(params.sort);
  const page = toNumber(first(params.page));

  return {
    keyword: first(params.keyword),
    category: first(params.category),
    subcategory: first(params.subcategory),
    brand: first(params.brand),
    minPrice: toNumber(first(params.minPrice)),
    maxPrice: toNumber(first(params.maxPrice)),
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as ProductSort) : undefined,
    // Ignored while sale prices are hidden (the proxy also redirects ?offers away).
    offers: (SHOW_DISCOUNTS && first(params.offers) === "true") || undefined,
    page: page && page >= 1 ? Math.floor(page) : undefined,
  };
}

// Fixed order keeps URLs tidy and stable.
const KEYS: (keyof ProductFilters)[] = [
  "keyword",
  "category",
  "subcategory",
  "brand",
  "minPrice",
  "maxPrice",
  "offers",
  "sort",
  "page",
];

/**
 * Link to /products with some filters changed. Any change other than `page`
 * resets to page 1. Pass `undefined` to remove a filter.
 */
export function productsHref(current: ProductFilters, changes: Partial<ProductFilters> = {}) {
  const next: ProductFilters = { ...current, ...changes };
  if (!("page" in changes)) next.page = undefined;
  if (next.page === 1) next.page = undefined;

  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = next[key];
    if (value !== undefined && value !== "" && value !== false) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
}

export function hasFilters(filters: ProductFilters) {
  return KEYS.some((key) => key !== "page" && filters[key] !== undefined);
}

export function priceLabel(min?: number, max?: number) {
  const fmt = (n: number) => n.toLocaleString("en-US");
  if (min !== undefined && max !== undefined) return `${fmt(min)} – ${fmt(max)} EGP`;
  if (min !== undefined) return `${fmt(min)}+ EGP`;
  if (max !== undefined) return `Under ${fmt(max)} EGP`;
  return "Price";
}
