"use client";

import type { MouseEvent } from "react";
import { ShoppingCart } from "lucide-react";
import Button, { type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { cn, focusRing } from "@/lib/cn";
import { flyToCart } from "@/lib/fly";
import { add, type ProductSnapshot } from "@/lib/store";
import { toastAdded, toastForAddLimit } from "@/lib/toast";

type AddToCartButtonProps = {
  snapshot: ProductSnapshot;
  quantity?: number;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
  /**
   * "pill": the compact product card pill (sage-light → primary-hover on hover).
   * Icon only when its card (an `@container`) is narrower than 14rem; the label stays for screen readers.
   */
  appearance?: "button" | "pill";
  /** Runs after a successful add (e.g. go to /cart, or remove from wishlist). */
  onAdded?: () => void;
};

export default function AddToCartButton({
  snapshot,
  quantity = 1,
  variant = "primary",
  size = "sm",
  className,
  label = "Add to Cart",
  appearance = "button",
  onAdded,
}: AddToCartButtonProps) {
  const outOfStock = snapshot.stock <= 0;

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const result = add(snapshot, quantity);
    if (result.status === "added") {
      // The dots start from the cart icon in this button; the pop-up waits for the final bounce.
      void flyToCart(button).then(() => toastAdded(snapshot));
    } else {
      toastForAddLimit(result);
    }
    if (result.status !== "out-of-stock") onAdded?.();
  };

  if (appearance === "pill") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={outOfStock}
        className={cn(
          "relative z-10 inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-semibold",
          "transition-ui duration-(--duration-base) ease-out motion-safe:active:scale-95",
          outOfStock
            ? "px-3 text-text-muted ring-1 ring-border"
            : // glass (charcoal 6% in the card) so it stands out on the warm-glass surface
            "w-10 bg-glass text-primary hover:bg-primary-hover hover:text-ivory @[14rem]:w-auto @[14rem]:px-3.5",
          focusRing,
          className,
        )}
      >
        {outOfStock ? (
          "Sold out"
        ) : (
          <>
            <ShoppingCart aria-hidden="true" className="size-4 shrink-0" />
            {/* <span className="sr-only @[14rem]:not-sr-only">Add to cart</span> */}
            <span className="sr-only">: {snapshot.title}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <Button variant={variant} size={size} disabled={outOfStock} onClick={onClick} className={className}>
      {!outOfStock && <ShoppingCart aria-hidden="true" className="size-4" />}
      {outOfStock ? "Out of stock" : label}
    </Button>
  );
}
