import Image from "next/image";
import type { ReactNode } from "react";
import AddToCartButton from "@/components/cart/AddToCartButton";
import WishlistButton from "@/components/cart/WishlistButton";
import Price, { isOnSale } from "@/components/Price";
import MorphLink from "@/components/product/MorphLink";
import QuickView from "@/components/product/QuickView";
import Stars from "@/components/Stars";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Skeleton from "@/components/ui/Skeleton";
import { discountPercent } from "@/lib/format";
import { toSnapshot } from "@/lib/snapshot";
import type { Product } from "@/lib/types";

function Rating({ value, count }: { value: number; count: number }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-text-muted">
      <Stars value={value} />
      <span className="sr-only">Rated {value} out of 5,</span>
      <span aria-hidden="true">{value.toFixed(1)}</span>
      <span>({count.toLocaleString("en-US")}<span className="sr-only"> reviews</span>)</span>
    </div>
  );
}

type ProductCardProps = {
  product: Product;
  priority?: boolean;
  /** Replaces the default "Add to Cart" button (e.g. wishlist actions). */
  actions?: ReactNode;
};

export default function ProductCard({ product, priority = false, actions }: ProductCardProps) {
  const { _id, title, imageCover, price, priceAfterDiscount, brand, category } = product;
  const snapshot = toSnapshot(product);

  return (
    <Card
      interactive
      data-morph-scope
      className="group relative flex h-full flex-col overflow-hidden has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background"
    >
      {/* data-morph: this image morphs into the product page gallery (MorphLink) */}
      <div data-morph className="relative aspect-square overflow-hidden bg-sage-light">
        <Image
          src={imageCover}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-contain p-4 mix-blend-multiply transition-transform duration-(--duration-slow) group-hover:scale-105"
        />
        {isOnSale(price, priceAfterDiscount) && (
          <Badge variant="danger" className="absolute left-3 top-3">
            -{discountPercent(price, priceAfterDiscount)}%
          </Badge>
        )}
        <div className="absolute right-2 top-2 z-10 flex flex-col gap-2">
          <WishlistButton snapshot={snapshot} className="size-10 bg-surface shadow-sm" />
          {/* Always visible on touch; fades in on hover/focus with a mouse */}
          <QuickView
            preview={{
              _id,
              title,
              imageCover,
              price,
              priceAfterDiscount,
              quantity: product.quantity,
              ratingsAverage: product.ratingsAverage,
              ratingsQuantity: product.ratingsQuantity,
              brand: brand ? { _id: brand._id, name: brand.name } : undefined,
            }}
            className="size-10 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-text-muted">{brand?.name ?? category?.name}</p>

        <h3 className="font-sans text-sm font-medium leading-snug">
          {/* Stretched link: the whole card opens the product */}
          <MorphLink href={`/products/${_id}`} className="line-clamp-2 outline-none after:absolute after:inset-0 hover:text-primary">
            {title}
          </MorphLink>
        </h3>

        <Rating value={product.ratingsAverage} count={product.ratingsQuantity} />

        <Price price={price} priceAfterDiscount={priceAfterDiscount} className="mt-auto pt-1" />

        <div className="relative z-10 mt-1 flex flex-col gap-2">
          {actions ?? <AddToCartButton snapshot={snapshot} className="w-full" />}
        </div>
      </div>
    </Card>
  );
}

export function ProductCardSkeleton() {
  return (
    <Card className="flex flex-col overflow-hidden">
      <Skeleton className="aspect-square rounded-none" />
      <div className="flex flex-col gap-2.5 p-4">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="mt-1 h-5 w-1/3" />
        <Skeleton className="h-9 w-full rounded-full" />
      </div>
    </Card>
  );
}
