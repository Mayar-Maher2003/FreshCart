import Image from "next/image";
import type { ReactNode } from "react";
import { Star } from "lucide-react";
import AddToCartButton from "@/components/cart/AddToCartButton";
import WishlistButton from "@/components/cart/WishlistButton";
import Price, { isOnSale } from "@/components/Price";
import HoverImage from "@/components/product/HoverImage";
import MorphLink from "@/components/product/MorphLink";
import QuickView from "@/components/product/QuickView";
import TiltCard from "@/components/product/TiltCard";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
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
  "object-contain p-4 mix-blend-multiply transition-transform duration-(--duration-slow) group-hover:scale-105";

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
    // "Framed editorial": a white card with the image as an inset frame.
    // TiltCard: lift, tilt and a larger shadow on hover (desktop, motion on).
    // @container: the add-to-cart pill turns icon-only on narrow cards.
    <TiltCard
      data-morph-scope
      className={cn(
        "@container group relative flex h-full flex-col rounded-lg border border-border bg-surface p-2 shadow-card",
        "pointer-fine:motion-safe:hover:shadow-card-hover",
        "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background",
      )}
    >
      {/* data-morph: this image morphs into the product page gallery (MorphLink) */}
      <div data-morph className="relative aspect-square overflow-hidden rounded-md bg-sage-light">
        <Image
          src={imageCover}
          alt=""
          fill
          priority={priority}
          sizes={IMAGE_SIZES}
          className={imageClass}
        />
        {/* Second view, crossfaded in on hover */}
        <HoverImage src={product.images?.[0]} sizes={IMAGE_SIZES} className={imageClass} />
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
        {/* Mouse only: a soft deep-green gradient at the bottom of the image on hover/focus,
            under the "Quick view" pill (ivory on pill + gradient ≥ 4.5:1 over white). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-1/2 bg-linear-to-t from-primary/55 to-transparent opacity-0 transition-opacity duration-(--duration-slow) ease-out pointer-fine:block pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100"
        />
        <QuickView
          preview={quickView}
          trigger="pill"
          className={cn(
            "absolute bottom-3 left-3 z-10 hidden pointer-fine:flex",
            "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100",
          )}
        />
        <div className="absolute right-2 top-2 z-10 flex flex-col gap-2">
          <WishlistButton snapshot={snapshot} className="size-10 bg-surface shadow-sm" />
          {/* Touch: the eye stays under the heart. (Mouse uses the pill above.) */}
          <QuickView preview={quickView} className="size-10 pointer-fine:hidden" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-1 pb-1 pt-2.5">
        <h3 className="text-base leading-snug">
          {/* Stretched link: the whole card opens the product */}
          <MorphLink href={`/products/${_id}`} className="line-clamp-2 outline-none after:absolute after:inset-0 hover:text-primary">
            {title}
          </MorphLink>
        </h3>

        <Rating value={product.ratingsAverage} count={product.ratingsQuantity} />

        {/* Price left, compact add-to-cart pill right (icon only on narrow cards, so it never wraps). */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-2">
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
    <Card className="flex flex-col p-2 shadow-card">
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
    </Card>
  );
}
