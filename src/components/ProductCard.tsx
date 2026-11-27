import Image from "next/image";
import type { ReactNode } from "react";
import { Star } from "lucide-react";
import AddToCartButton from "@/components/cart/AddToCartButton";
import WishlistButton from "@/components/cart/WishlistButton";
import Price, { isOnSale } from "@/components/Price";
import MorphLink from "@/components/product/MorphLink";
import QuickView from "@/components/product/QuickView";
import TiltCard from "@/components/product/TiltCard";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { discountPercent } from "@/lib/format";
import { toSnapshot } from "@/lib/snapshot";
import type { Product } from "@/lib/types";

/** "★ 4.2 · 59 reviews" on one small muted line. */
function Rating({ value, count }: { value: number; count: number }) {
  return (
    <p className="flex items-center gap-1 truncate text-xs text-text-muted">
      <Star aria-hidden="true" className="size-3.5 shrink-0 fill-current text-primary" />
      <span className="sr-only">Rated {value.toFixed(1)} out of 5, {count.toLocaleString("en-US")} reviews</span>
      <span aria-hidden="true">
        {value.toFixed(1)} · {count.toLocaleString("en-US")} {count === 1 ? "review" : "reviews"}
      </span>
    </p>
  );
}

/** 2 / 3 / 4 columns (ProductGrid). */
const IMAGE_SIZES = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";
const imageClass =
  "product-tone object-contain p-4 mix-blend-multiply group-hover:scale-105";

type ProductCardProps = {
  product: Product;
  priority?: boolean;
  /** Replaces the default "Add to Cart" button (e.g. wishlist actions). */
  actions?: ReactNode;
};

export default function ProductCard({ product, priority = false, actions }: ProductCardProps) {
  const { _id, title, imageCover, price, priceAfterDiscount, brand, category } = product;
  const snapshot = toSnapshot(product);
  const quickView = {
    _id,
    title,
    imageCover,
    price,
    priceAfterDiscount,
    quantity: product.quantity,
    ratingsAverage: product.ratingsAverage,
    ratingsQuantity: product.ratingsQuantity,
    brand: brand ? { _id: brand._id, name: brand.name } : undefined,
  };

  return (
    // One seamless warm-glass surface: the image (multiply, so its white
    // background melts into the card) and the text share it, no inner frame.
    // TiltCard: lift, tilt and a larger shadow on hover (desktop, motion on).
    // @container: the add-to-cart pill turns icon-only on narrow cards.
    // data-tone-scope: the photo's warm tone eases back to true colors on hover/focus.
    <TiltCard
      data-morph-scope
      data-tone-scope
      className={cn(
        "theme-light warm-glass @container group relative flex h-full flex-col rounded-lg p-2 shadow-card ring-1 ring-ivory/10",
        "pointer-fine:motion-safe:hover:shadow-card-hover",
        "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-sand has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-ink",
      )}
    >
      {/* data-morph: this image morphs into the product page gallery (MorphLink) */}
      <div data-morph className="relative aspect-square overflow-hidden rounded-md">
        <Image src={imageCover} alt="" fill priority={priority} sizes={IMAGE_SIZES} className={imageClass} />
        {/* Category pill (and the sale badge, when discounts are shown), top-left, clear of the heart. */}
        <div className="absolute left-2 top-2 z-10 flex max-w-[calc(100%-3.5rem)] flex-col items-start gap-1.5">
          {(category?.name ?? brand?.name) && (
            <span className="max-w-full truncate rounded-full bg-surface/85 px-2.5 py-1 text-xs font-medium text-primary backdrop-blur-sm">
              {category?.name ?? brand?.name}
            </span>
          )}
          {isOnSale(price, priceAfterDiscount) && (
            <Badge variant="danger">-{discountPercent(price, priceAfterDiscount)}%</Badge>
          )}
        </div>
        {/* The heart + Quick View eye pair: same chip (lib/cn iconChip), always visible. */}
        <div className="absolute right-2 top-2 z-10 flex flex-col gap-2">
          <WishlistButton snapshot={snapshot} chip />
          <QuickView preview={quickView} />
        </div>
      </div>

      {/* Reflection on hover (mouse + motion only, globals.css): above the image
          and surface (z-1), below the pills (z-10) and the text column (z-2). */}
      <span aria-hidden="true" className="card-sheen">
        <span />
        <span />
      </span>

      {/* z-2 without `relative`: lifts the text above the sheen while the
          stretched title link still covers the whole card. */}
      <div className="z-[2] flex flex-1 flex-col gap-1.5 px-1 pb-1 pt-2.5">
        <h3 className="text-base leading-snug">
          {/* Stretched link: the whole card opens the product */}
          <MorphLink href={`/products/${_id}`} className="line-clamp-2 outline-none after:absolute after:inset-0 hover:text-primary">
            {title}
          </MorphLink>
        </h3>

        <Rating value={product.ratingsAverage} count={product.ratingsQuantity} />

        {/* Price left, compact add-to-cart pill right (icon only on narrow cards, so it never wraps). */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-0.5">
          <Price price={price} priceAfterDiscount={priceAfterDiscount} size="card" />
          {!actions && <AddToCartButton snapshot={snapshot} appearance="pill" />}
        </div>

        {/* Wishlist page: its own actions (Move to cart, Remove) under the price. */}
        {actions && <div className="relative z-10 mt-1 flex flex-col gap-2">{actions}</div>}
      </div>
    </TiltCard>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="theme-light warm-glass flex flex-col rounded-lg p-2 shadow-card ring-1 ring-ivory/10">
      <Skeleton className="aspect-square rounded-md" />
      <div className="flex flex-col gap-2 px-1 pb-1 pt-2.5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <div className="mt-2 flex items-center justify-between">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}
