"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import ProductCard, { ProductCardSkeleton } from "@/components/ProductCard";
import Button, { buttonStyles } from "@/components/ui/Button";
import { getProductsByIds } from "@/lib/actions";
import { removeFromWishlist, toSnapshot, useHydrated, useWishlist } from "@/lib/store";
import type { Product } from "@/lib/types";
import AddToCartButton from "./AddToCartButton";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4";

function EmptyWishlist() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-16 text-center">
      <Heart aria-hidden="true" className="size-10 text-sage" strokeWidth={1.5} />
      <h2 className="text-xl">Nothing saved yet</h2>
      <p className="text-sm text-text-muted">Tap the heart on any product to save it here.</p>
      <Link href="/products" className={buttonStyles({ className: "mt-2" })}>
        Browse products
      </Link>
    </div>
  );
}

export default function WishlistView() {
  const wishlist = useWishlist();
  const hydrated = useHydrated();
  // Full, fresh product data (ratings, brand, current price) for ProductCard.
  const [products, setProducts] = useState<Record<string, Product | null>>({});
  const [failed, setFailed] = useState(false);

  const missingKey = wishlist
    .map((w) => w.productId)
    .filter((id) => !(id in products))
    .join(",");

  useEffect(() => {
    if (!hydrated || !missingKey) return;
    let active = true;
    getProductsByIds(missingKey.split(","))
      .then((fresh) => {
        if (!active) return;
        setFailed(false);
        setProducts((prev) => ({ ...prev, ...fresh }));
        // Products that no longer exist are dropped quietly.
        for (const [id, product] of Object.entries(fresh)) if (!product) removeFromWishlist(id);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [hydrated, missingKey]);

  if (!hydrated) {
    return (
      <div className={grid} aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (wishlist.length === 0) return <EmptyWishlist />;

  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-text-muted">We couldn&apos;t load your saved items.</p>
        <Button variant="outline" onClick={() => location.reload()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="mb-5 text-sm text-text-muted">
        {wishlist.length} saved {wishlist.length === 1 ? "item" : "items"}
      </p>
      <ul className={grid}>
        {wishlist.map(({ productId }) => {
          const product = products[productId];
          if (product === null) return null;
          return (
            <li key={productId}>
              {product ? (
                <ProductCard
                  product={product}
                  actions={
                    <>
                      <AddToCartButton
                        snapshot={toSnapshot(product)}
                        variant="primary"
                        label="Move to cart"
                        className="w-full"
                        onAdded={() => removeFromWishlist(productId)}
                      />
                      <Button variant="ghost" size="sm" className="w-full" onClick={() => removeFromWishlist(productId)}>
                        Remove
                      </Button>
                    </>
                  }
                />
              ) : (
                <ProductCardSkeleton />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
