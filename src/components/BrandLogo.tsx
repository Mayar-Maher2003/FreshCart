import Image from "next/image";
import Link from "next/link";
import Card from "@/components/ui/Card";
import { cn, focusRing } from "@/lib/cn";
import type { Brand } from "@/lib/types";

/**
 * Logo card linking to the brand's products. Used on home and /brands.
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
  const logo = (
    <span className="relative block aspect-3/2 w-full">
      <Image
        src={brand.image}
        alt=""
        fill
        sizes="(min-width: 1024px) 160px, 33vw"
        className="object-contain mix-blend-multiply"
      />
    </span>
  );

  return (
    <Link
      href={`/products?brand=${brand._id}`}
      aria-label={showName ? undefined : brand.name}
      className={cn("group block h-full rounded-lg", focusRing)}
    >
      {variant === "framed" ? (
        <span className="flex h-full items-center justify-center rounded-lg bg-text/6 p-3 ring-1 ring-text/10 transition-[background-color,translate] duration-(--duration-slow) ease-out group-hover:bg-text/9 motion-safe:group-hover:-translate-y-0.5">
          <span className="block w-full rounded-md bg-surface px-3 py-1">{logo}</span>
        </span>
      ) : (
        <Card interactive className="flex h-full flex-col items-center justify-center gap-2 p-4">
          {logo}
          {showName && (
            <span className="text-sm font-medium text-text group-hover:text-primary">{brand.name}</span>
          )}
        </Card>
      )}
    </Link>
  );
}
