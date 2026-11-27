import Image from "next/image";
import Link from "next/link";
import Card from "@/components/ui/Card";
import { cn, focusRing } from "@/lib/cn";
import { getBrandLogo } from "@/lib/brandLogos";
import type { Brand } from "@/lib/types";

/** The logo box's width / height (aspect-3/2). */
const BOX_ASPECT = 1.5;

/**
 * Equal visual weight for square marks and long wordmarks: the logo's area
 * stays about the same (height shrinks with 1/√aspect), scaled by the logo's
 * `weight` and capped to the box. Returns width/height as percentages of the
 * 3:2 logo box.
 */
function opticalSize(aspect: number, weight: number) {
  let height = (0.5 * weight) / Math.sqrt(aspect);
  let width = (height * aspect) / BOX_ASPECT;
  const fit = Math.min(1, 0.9 / width, 0.8 / height);
  height *= fit;
  width *= fit;
  return { width: `${(width * 100).toFixed(1)}%`, height: `${(height * 100).toFixed(1)}%` };
}

/**
 * Logo card linking to the brand's products. Used on home and /brands.
 * Brands in `lib/brandLogos.ts` show a local logo (SVG or transparent PNG) in their real colors (always,
 * no hover change); the rest fall back to the API's PNG.
 * `framed` (home): the logo on a small light chip inside a soft charcoal
 * frame (6% fill, 10% border), slightly darker with a small lift on hover.
 */
export default function BrandLogo({
  brand,
  showName = false,
  variant = "card",
}: {
  brand: Brand;
  showName?: boolean;
  variant?: "card" | "framed";
}) {
  const file = getBrandLogo(brand.name);
  const logo = (
    <span className="relative block aspect-3/2 w-full">
      {file ? (
        // Static file served as-is (unoptimized); width/height only set the ratio,
        // the style sizes it inside the box.
        <Image
          src={file.src}
          alt=""
          width={Math.round(file.aspect * 100)}
          height={100}
          unoptimized
          className="absolute inset-0 m-auto"
          style={opticalSize(file.aspect, file.weight)}
        />
      ) : (
        <Image
          src={brand.image}
          alt=""
          fill
          sizes="(min-width: 1024px) 160px, 33vw"
          className="object-contain mix-blend-multiply"
        />
      )}
    </span>
  );

  return (
    <Link
      href={`/products?brand=${brand._id}`}
      aria-label={showName ? undefined : brand.name}
      className={cn("group block h-full rounded-lg", focusRing)}
    >
      {variant === "framed" ? (
        <span className="flex h-full items-center justify-center rounded-lg bg-glass p-3 ring-1 ring-glass-border transition-[background-color,translate] duration-(--duration-slow) ease-out group-hover:bg-glass-hover motion-safe:group-hover:-translate-y-0.5">
          <span className="theme-light warm-glass block w-full rounded-md px-3 py-1">{logo}</span>
        </span>
      ) : (
        <Card interactive className="flex h-full flex-col items-center justify-center gap-3 p-3">
          {/* Logos (many on opaque light backgrounds) always sit on a light chip. */}
          <span className="theme-light warm-glass block w-full rounded-md px-3 py-1">{logo}</span>
          {showName && (
            <span className="text-sm font-medium text-text group-hover:text-primary">{brand.name}</span>
          )}
        </Card>
      )}
    </Link>
  );
}
