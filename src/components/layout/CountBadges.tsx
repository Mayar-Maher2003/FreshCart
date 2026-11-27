"use client";

import { useState } from "react";
import { useCartFlying } from "@/lib/fly";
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
        className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 animate-fade-in items-center justify-center overflow-hidden rounded-full bg-primary px-1 text-xs font-semibold text-on-primary over-hero:bg-background over-hero:text-primary"
      >
        <span key={count} className="block animate-count-in">
          {count > 99 ? "99+" : count}
        </span>
      </span>
    </>
  );
}

/** While an image flies to the cart (lib/fly), keeps the old number until it lands. */
export function CartCountBadge() {
  const live = useCartCount();
  const flying = useCartFlying();
  const [shown, setShown] = useState(live);
  if (!flying && shown !== live) setShown(live);
  return <Badge count={flying ? shown : live} unit="item" />;
}

export function WishlistCountBadge() {
  return <Badge count={useWishlist().length} unit="item" />;
}
