"use client";

import { useCartCount, useWishlist } from "@/lib/store";

function Badge({ count, unit }: { count: number; unit: string }) {
  if (count <= 0) return null;
  return (
    <>
      <span className="sr-only">
        , {count} {count === 1 ? unit : `${unit}s`}
      </span>
      {/* The pill fades in once; key={count} re-mounts the number so it slides up on every change */}
      <span
        aria-hidden="true"
        className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 animate-fade-in items-center justify-center overflow-hidden rounded-full bg-primary px-1 text-xs font-semibold text-on-primary"
      >
        <span key={count} className="block animate-count-in">
          {count > 99 ? "99+" : count}
        </span>
      </span>
    </>
  );
}

export function CartCountBadge() {
  return <Badge count={useCartCount()} unit="item" />;
}

export function WishlistCountBadge() {
  return <Badge count={useWishlist().length} unit="item" />;
}
