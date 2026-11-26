"use client";

import { Heart } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";
import { toggleWishlist, useIsWishlisted, type ProductSnapshot } from "@/lib/store";

/** Heart that fills when the product is saved. */
export default function WishlistButton({
  snapshot,
  className,
  iconClassName = "size-4.5",
}: {
  snapshot: ProductSnapshot;
  className?: string;
  iconClassName?: string;
}) {
  const saved = useIsWishlisted(snapshot.productId);

  return (
    <button
      type="button"
      onClick={() => toggleWishlist(snapshot)}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${snapshot.title} from wishlist` : `Save ${snapshot.title} to wishlist`}
      className={cn(
        "flex items-center justify-center rounded-full transition-colors hover:text-primary active:scale-95",
        saved ? "text-primary" : "text-text",
        focusRing,
        className,
      )}
    >
      <Heart aria-hidden="true" className={cn(iconClassName, saved && "fill-current")} />
    </button>
  );
}
