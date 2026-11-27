import type { Category } from "@/lib/types";

/**
 * Our own category photos (Pexels, credits in CREDITS.md), keyed by API
 * category id, replacing the API's low-res images with baked-in labels.
 * Files live in `public/assets/categories/<slug>.avif`: AVIF, 1200px on the
 * short side (enough for the 4:5 /categories card on a 2x screen).
 * `focus` is the object-position used for both crops (the 4:5 card and the
 * home-row circle), checked on both.
 * A category not listed here (e.g. a new one) falls back to the API image.
 */
const IMAGES: Record<string, { file: string; focus: string }> = {
  "6439d61c0049ad0b52b90051": { file: "music", focus: "55% 60%" }, // Music: the turntable
  "6439d5b90049ad0b52b90048": { file: "mens-fashion", focus: "48% 30%" }, // Men's Fashion: face + jacket
  "6439d58a0049ad0b52b9003f": { file: "womens-fashion", focus: "55% 50%" }, // Women's Fashion: the rack
  "6439d41c67d9aa4ca97064d5": { file: "supermarket", focus: "40% 50%" }, // SuperMarket: carrots + leeks
  "6439d40367d9aa4ca97064cc": { file: "baby-and-toys", focus: "58% 45%" }, // Baby & Toys: baby + toys
  "6439d3e067d9aa4ca97064c3": { file: "home", focus: "30% 55%" }, // Home: armchair + plants
  "6439d3c867d9aa4ca97064ba": { file: "books", focus: "50% 72%" }, // Books: cup on books
  "6439d30b67d9aa4ca97064b1": { file: "beauty-and-health", focus: "55% 35%" }, // Beauty & Health: face
  // Mobiles: pre-cropped to 4:5 around the phone (the full frame put it under the card's gradient).
  "6439d2f467d9aa4ca97064a8": { file: "mobiles", focus: "50% 0%" },
  "6439d2d167d9aa4ca970649f": { file: "electronics", focus: "50% 68%" }, // Electronics: laptop + lamp
};

export type CategoryImage = {
  src: string;
  /** object-position for the crop. */
  focus: string;
  /** false = the API image (has a label baked into its bottom). */
  local: boolean;
};

export function getCategoryImage(category: Pick<Category, "_id" | "image">): CategoryImage {
  const own = IMAGES[category._id];
  return own
    ? { src: `/assets/categories/${own.file}.avif`, focus: own.focus, local: true }
    : { src: category.image, focus: "50% 50%", local: false };
}
