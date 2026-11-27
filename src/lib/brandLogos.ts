/**
 * Brand logos shown in their real colors on home and /brands, keyed by
 * normalized API brand name. Files live in `public/logos/<key>.svg` (or `.png`).
 *
 * PNG logos (`ext: "png"`): the API's small greyscale logos, processed once
 * (scratch tooling): upscaled 2x, the light background turned transparent
 * (darkness → opacity), cropped to the artwork and filled with the brand's
 * main color, or kept black at the original shading where no official
 * color could be found (listed in CREDITS.md).
 *
 * Generated once (scratch tooling, not in the repo): svgo-optimized, then each
 * viewBox cropped to the logo's painted pixels (measured in headless Chrome),
 * so `aspect` (width / height) is the artwork itself, with no padding.
 * Sources and licences are in CREDITS.md: Simple Icons (CC0, filled with the
 * brand hex; Sony shown black) and Wikimedia Commons public-domain logos.
 * Brand colors inside the SVGs are brand data, not design tokens (see CLAUDE.md).
 *
 * `weight` nudges the optical size: < 1 for heavy solid shapes, > 1 for thin
 * or detailed marks. Checked side by side in a preview grid.
 * Brands not listed here fall back to the API logo.
 */
export type BrandLogoFile = { src: string; aspect: number; weight: number };

const LOGOS: Record<string, { aspect: number; weight?: number; ext?: "png" }> = {
  // Simple Icons
  dell: { aspect: 1, weight: 1.05 },
  lenovo: { aspect: 2.993, weight: 0.95 },
  sony: { aspect: 5.66 },
  honor: { aspect: 5.195 },
  nokia: { aspect: 4.255 },
  oppo: { aspect: 4.181 },
  huawei: { aspect: 1.326 },
  apple: { aspect: 0.815 },
  xiaomi: { aspect: 1, weight: 0.88 },
  samsung: { aspect: 6.486 },
  puma: { aspect: 1.296, weight: 1.1 },
  reebok: { aspect: 3.563, weight: 1.1 },
  adidas: { aspect: 1.592 },
  nike: { aspect: 2.856, weight: 1.05 },
  toshiba: { aspect: 6.557 },
  // Wikimedia Commons
  canon: { aspect: 4.776 },
  infinix: { aspect: 4.587, weight: 0.92 },
  realme: { aspect: 3.33, weight: 0.95 },
  jackjones: { aspect: 9.033 },
  lcwaikiki: { aspect: 7.11 },
  skechers: { aspect: 10.882 },
  defacto: { aspect: 4.908, weight: 1.05 },
  beko: { aspect: 2.857, weight: 0.88 },
  kenwood: { aspect: 6.88 },
  blackdecker: { aspect: 1.939, weight: 1.2 },
  philips: { aspect: 5.442 },
  braun: { aspect: 2.36 },
  garnier: { aspect: 6.107 },
  carolinaherrera: { aspect: 15.936, weight: 1.25 },
  calvinklein: { aspect: 6.405 },
  loreal: { aspect: 5.517 },
  maybelline: { aspect: 6.672, weight: 1.15 },
  chicco: { aspect: 1.781, weight: 1.1 },
  lipton: { aspect: 1.006, weight: 1.2 },
  persil: { aspect: 3.006, weight: 0.9 },
  reserved: { aspect: 9.085 },
  // API logos, processed to PNG (tinted with the brand color, or kept black)
  abuauf: { aspect: 3.924, weight: 1.15, ext: "png" },
  aldaha: { aspect: 1.526, weight: 1.1, ext: "png" },
  andora: { aspect: 2.117, ext: "png" },
  ariel: { aspect: 0.9, weight: 1.15, ext: "png" },
  babyjoy: { aspect: 3, ext: "png" },
  bourjois: { aspect: 5.712, weight: 1.1, ext: "png" },
  crystal: { aspect: 2.914, weight: 1, ext: "png" },
  downy: { aspect: 1.688, weight: 1.15, ext: "png" },
  essence: { aspect: 2.71, ext: "png" },
  finebaby: { aspect: 1.797, weight: 1.2, ext: "png" },
  fresh: { aspect: 3.784, weight: 1, ext: "png" },
  kemei: { aspect: 3.593, ext: "png" },
  mienta: { aspect: 3.95, weight: 0.95, ext: "png" },
  molfix: { aspect: 1.224, weight: 1.1, ext: "png" },
  oxi: { aspect: 1.596, ext: "png" },
  pampers: { aspect: 1.734, weight: 1.2, ext: "png" },
  rihana: { aspect: 2.084, ext: "png" },
  tornado: { aspect: 6.919, weight: 0.9, ext: "png" },
};

/** "SONY", "Black + Decker" → "sony", "blackdecker" */
const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

export function getBrandLogo(name: string): BrandLogoFile | undefined {
  const key = normalize(name);
  const logo = LOGOS[key];
  return logo && { src: `/logos/${key}.${logo.ext ?? "svg"}`, aspect: logo.aspect, weight: logo.weight ?? 1 };
}
