"use client";

import { ShoppingCart } from "lucide-react";
import Button, { type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { add, type ProductSnapshot } from "@/lib/store";
import { toastForAdd } from "@/lib/toast";

type AddToCartButtonProps = {
  snapshot: ProductSnapshot;
  quantity?: number;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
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
  onAdded,
}: AddToCartButtonProps) {
  const outOfStock = snapshot.stock <= 0;

  const onClick = () => {
    const result = add(snapshot, quantity);
    toastForAdd(result);
    if (result.status !== "out-of-stock") onAdded?.();
  };

  return (
    <Button variant={variant} size={size} disabled={outOfStock} 
    onClick={onClick} className={className}>
      {!outOfStock && <ShoppingCart aria-hidden="true" className="size-4" />}
      {outOfStock ? "Out of stock" : label}
    </Button>
  );
}
