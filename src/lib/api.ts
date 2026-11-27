// FreshCart API layer. Server-side only: call these from Server Components.
//
// Caching (Next 16 Cache Components):
//   categories, subcategories, brands -> cacheLife("days")   (rarely change)
//   products                          -> cacheLife("minutes") (price/stock change)
// Errors throw ApiError and reach the nearest error.tsx. Single-item getters
// (getCategory, getBrand, getProduct) return null when the item doesn't exist,
// because an error's class is lost when it crosses a "use cache" boundary.
//
// API quirks worth knowing:
//   - Page size is capped at 50. Use fetchAll() to get everything.
//   - A malformed id returns a 500, so ids are validated with isValidId().
//   - The `keyword` filter returns nothing, so text search is done here.

import { cacheLife, cacheTag } from "next/cache";
import { normalizeTerm, searchText, toSearchItem, type SearchItem } from "./search";
import type {
  Brand,
  Category,
  ItemResponse,
  ListResponse,
  Product,
  ProductDetails,
  ProductQuery,
  SubCategory,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const MAX_PAGE_SIZE = 50;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    /** Field name for validation errors (e.g. "email", "phone"). */
    public field?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isNotFound(error: unknown) {
  return error instanceof ApiError && (error.status === 404 || error.status === 400);
}

/** Fetch one item; null when the id is malformed or unknown. */
async function fetchItem<T>(path: string, itemId: string): Promise<T | null> {
  if (!isValidId(itemId)) return null;
  try {
    return (await apiFetch<ItemResponse<T>>(`${path}/${id(itemId)}`)).data;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/** API ids are 24-character hex strings (MongoDB ObjectIds). */
export function isValidId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

type Params = Record<string, string | number | undefined>;

async function apiFetch<T>(path: string, params: Params = {}): Promise<T> {
  return apiRequest<T>(path, { params });
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  params?: Params;
  body?: unknown;
  /** Auth token, sent in the API's "token" header. Server-side only. */
  token?: string;
};

/** Low-level request. Public reads use apiFetch; authenticated calls go through lib/account.ts. */
export async function apiRequest<T>(path: string, { method = "GET", params = {}, body, token }: RequestOptions = {}): Promise<T> {
  if (!API_URL) throw new ApiError("NEXT_PUBLIC_API_URL is not set", 500);

  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.token = token;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      // Never cache personal data.
      cache: token || method !== "GET" ? "no-store" : undefined,
    });
  } catch {
    throw new ApiError("We couldn't reach the store. Please check your connection.", 503);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Two error shapes: { message } and { message: "fail", errors: { msg, param } }
    const validation = data?.errors && typeof data.errors.msg === "string" ? data.errors : null;
    const message =
      validation?.msg ||
      (data && typeof data.message === "string" && data.message !== "fail" && data.message) ||
      "Something went wrong. Please try again.";
    throw new ApiError(message, res.status, validation?.param);
  }
  return data as T;
}

/** Fetch every page of a list endpoint (the API returns at most 50 per page). */
async function fetchAll<T>(path: string, params: Params = {}): Promise<ListResponse<T>> {
  const first = await apiFetch<ListResponse<T>>(path, { ...params, limit: MAX_PAGE_SIZE, page: 1 });
  const pages = first.metadata?.numberOfPages ?? 1;

  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
      apiFetch<ListResponse<T>>(path, { ...params, limit: MAX_PAGE_SIZE, page: i + 2 }),
    ),
  );
  const data = [first, ...rest].flatMap((r) => r.data);

  return {
    results: data.length,
    metadata: { currentPage: 1, numberOfPages: 1, limit: data.length },
    data,
  };
}

const id = (value: string) => encodeURIComponent(value);

/* ------------------------------ Categories ------------------------------ */

export async function getCategories() {
  "use cache";
  cacheLife("days");
  cacheTag("categories");
  return fetchAll<Category>("/categories");
}

export async function getCategory(categoryId: string) {
  "use cache";
  cacheLife("days");
  cacheTag("categories");
  return fetchItem<Category>("/categories", categoryId);
}

/* ---------------------------- Subcategories ----------------------------- */

export async function getSubCategories() {
  "use cache";
  cacheLife("days");
  cacheTag("subcategories");
  return fetchAll<SubCategory>("/subcategories");
}

export async function getSubCategoriesByCategory(categoryId: string) {
  "use cache";
  cacheLife("days");
  cacheTag("subcategories");
  return fetchAll<SubCategory>(`/categories/${id(categoryId)}/subcategories`);
}

/* -------------------------------- Brands -------------------------------- */

export async function getBrands() {
  "use cache";
  cacheLife("days");
  cacheTag("brands");
  return fetchAll<Brand>("/brands");
}

export async function getBrand(brandId: string) {
  "use cache";
  cacheLife("days");
  cacheTag("brands");
  return fetchItem<Brand>("/brands", brandId);
}

/* ------------------------------- Products ------------------------------- */

export async function getProducts(query: ProductQuery = {}): Promise<ListResponse<Product>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const { category, subcategory, brand, offers, minPrice, maxPrice, sort, keyword } = query;
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.limit ?? 12)));

  // Invalid ids would make the API fail with a 500, so they're dropped.
  const filters: Params = {
    "category[in]": isValidId(category) ? category : undefined,
    subcategory: isValidId(subcategory) ? subcategory : undefined,
    brand: isValidId(brand) ? brand : undefined,
    "priceAfterDiscount[gt]": offers ? 0 : undefined,
    "price[gte]": minPrice,
    "price[lte]": maxPrice,
    sort,
  };

  const term = normalizeTerm(keyword ?? "");
  if (!term) {
    return apiFetch<ListResponse<Product>>("/products", { ...filters, page, limit });
  }

  // Text search over ALL matching products, then paginate here (rules in lib/search).
  const all = await fetchAll<Product>("/products", filters);
  const matches = all.data.filter((p) => searchText(p).includes(term));
  const numberOfPages = Math.ceil(matches.length / limit);

  return {
    results: matches.length,
    metadata: {
      currentPage: page,
      numberOfPages,
      limit,
      nextPage: page < numberOfPages ? page + 1 : undefined,
      prevPage: page > 1 ? page - 1 : undefined,
    },
    data: matches.slice((page - 1) * limit, page * limit),
  };
}

/** Every product as a small search row, for the header's instant search. */
export async function getSearchIndex(): Promise<SearchItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const all = await fetchAll<Product>("/products");
  return all.data.map(toSearchItem);
}

export async function getProduct(productId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products", `product-${productId}`);
  return fetchItem<ProductDetails>("/products", productId);
}
