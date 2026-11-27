/**
 * Brand logos shown in their real colors on home and /brands, keyed by
 * normalized API brand name. Files live in `public/logos/<key>.svg`.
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

const LOGOS: Record<string, { aspect: number; weight?: number }> = {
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
};

/** "SONY", "Black + Decker" → "sony", "blackdecker" */
const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

export function getBrandLogo(name: string): BrandLogoFile | undefined {
  const key = normalize(name);
  const logo = LOGOS[key];
  return logo && { src: `/logos/${key}.svg`, aspect: logo.aspect, weight: logo.weight ?? 1 };
}
