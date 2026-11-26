"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AddToCartButton from "@/components/cart/AddToCartButton";
import QuantityStepper from "@/components/cart/QuantityStepper";
import Price from "@/components/Price";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { add, type ProductSnapshot } from "@/lib/store";
import { showToast } from "@/lib/toast";

const LOW_STOCK = 10;

export default function PurchasePanel({ snapshot }: { snapshot: ProductSnapshot }) {
  const { title, price, priceAfterDiscount, stock } = snapshot;
  const [quantity, setQuantity] = useState(1);
  const [showBar, setShowBar] = useState(false);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const inStock = stock > 0;

  // Show the mobile bar once the main buttons have scrolled up out of view.
  useEffect(() => {
    const el = buttonsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const buyNow = () => {
    const result = add(snapshot, quantity);
    if (result.status === "out-of-stock") return showToast("This item is out of stock");
    if (result.status === "capped") showToast(`Only ${result.quantity} available. Your cart has ${result.quantity}.`);
    router.push("/cart");
  };

  return (
    <>
      <div className="flex flex-col gap-3">
        {inStock ? (
          <div className="flex flex-wrap items-center gap-4">
            <QuantityStepper value={quantity} max={stock} onChange={setQuantity} />
            {stock <= LOW_STOCK && <p className="text-sm text-text-muted">Only {stock} left</p>}
          </div>
        ) : (
          <p className="text-sm font-medium text-danger">Out of stock</p>
        )}

        <div ref={buttonsRef} className="flex flex-col gap-3 sm:flex-row">
          <AddToCartButton snapshot={snapshot} quantity={quantity} variant="primary" size="lg" className="sm:flex-1" />
          <Button size="lg" variant="outline" disabled={!inStock} onClick={buyNow} className="sm:flex-1">
            Buy Now
          </Button>
        </div>
      </div>

      {/* Mobile sticky bar. data-reveal-skip: never moved by the info column reveal (it is position: fixed) */}
      <div
        data-reveal-skip
        inert={!showBar}
        aria-hidden={!showBar}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-4 py-3 shadow-lg transition-transform duration-(--duration-slow) lg:hidden",
          showBar ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="mx-auto flex max-w-page items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-xs text-text-muted">{title}</p>
            <Price price={price} priceAfterDiscount={priceAfterDiscount} />
          </div>
          <AddToCartButton snapshot={snapshot} quantity={quantity} variant="primary" size="md" className="shrink-0" />
        </div>
      </div>
    </>
  );
}
