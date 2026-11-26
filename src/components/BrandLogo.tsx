import Image from "next/image";
import Link from "next/link";
import Card from "@/components/ui/Card";
import { cn, focusRing } from "@/lib/cn";
import type { Brand } from "@/lib/types";

/** Logo card linking to the brand's products. Used on home and /brands. */
export default function BrandLogo({ brand, showName = false }: { brand: Brand; showName?: boolean }) {
  return (
    <Link
      href={`/products?brand=${brand._id}`}
      aria-label={showName ? undefined : brand.name}
      className={cn("group block h-full rounded-lg", focusRing)}
    >
      <Card interactive className="flex h-full flex-col items-center justify-center gap-2 p-4">
        <span className="relative block aspect-3/2 w-full">
          <Image
            src={brand.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 160px, 33vw"
            className="object-contain mix-blend-multiply"
          />
        </span>
        {showName && (
          <span className="text-sm font-medium text-text group-hover:text-primary">{brand.name}</span>
        )}
      </Card>
    </Link>
  );
}
