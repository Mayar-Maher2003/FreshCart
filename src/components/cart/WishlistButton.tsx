"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { cn, focusRing, iconChip } from "@/lib/cn";
import { toggleWishlist, useIsWishlisted, type ProductSnapshot } from "@/lib/store";
import { toastWishlist } from "@/lib/toast";

/**
 * Heart that fills softly when the product is saved, with a small pop.
 * The pop plays only on the user's own click, not when saved state loads.
 */
export default function WishlistButton({
  snapshot,
  className,
  iconClassName = "size-4.5",
  chip = false,
}: {
  snapshot: ProductSnapshot;
  className?: string;
  iconClassName?: string;
  /** Product card: the `iconChip` look shared with the Quick View eye (subtle hover, no color switch). */
  chip?: boolean;
}) {
  const saved = useIsWishlisted(snapshot.productId);
  const [pop, setPop] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        if (!saved) setPop(true);
        toastWishlist(snapshot, toggleWishlist(snapshot));
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${snapshot.title} from wishlist` : `Save ${snapshot.title} to wishlist`}
      className={cn(
        "flex items-center justify-center rounded-full transition-ui duration-(--duration-base) ease-out motion-safe:active:scale-95",
        chip ? iconChip : "hover:text-primary",
        saved ? "text-primary" : "text-text",
        focusRing,
        className,
      )}
    >
      <Heart
        aria-hidden="true"
        onAnimationEnd={() => setPop(false)}
        className={cn(
          iconClassName,
          "fill-current transition-[fill-opacity] duration-(--duration-slow) ease-out",
          saved ? "[fill-opacity:1]" : "[fill-opacity:0]",
          pop && saved && "animate-heart-pop",
        )}
      />
    </button>
  );
}
