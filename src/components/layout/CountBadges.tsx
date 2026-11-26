"use client";

import { useCartCount, useWishlist } from "@/lib/store";

function Badge({ count, unit }: { count: number; unit: string }) {
  if (count <= 0) return null;
  return (
    <>
      <span className="sr-only">
        , {count} {count === 1 ? unit : `${unit}s`}
      </span>
      {/* key={count} re-mounts the badge so the bump plays on every change */}
      <span
        key={count}
        aria-hidden="true"
        className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 animate-bump items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-on-primary"
      >
        {count > 99 ? "99+" : count}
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
