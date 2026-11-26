"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Price from "@/components/Price";
import Button, { buttonStyles } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Dialog from "@/components/ui/Dialog";
import Skeleton from "@/components/ui/Skeleton";
import { cn, focusRing } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import {
  cartTotals,
  clear,
  FREE_SHIPPING_THRESHOLD,
  getItems,
  refreshCartData,
  remove,
  unitPrice,
  updateQuantity,
  useCart,
  useHydrated,
  useSession,
  type CartItem,
  type ItemChange,
} from "@/lib/store";
import QuantityStepper from "./QuantityStepper";

/* ------------------------------- Row ------------------------------- */

function changeNote(change?: ItemChange) {
  if (!change) return null;
  if (change.unavailable) return "No longer available. Please remove it.";
  const notes: string[] = [];
  if (change.priceChanged) notes.push(`Price changed to ${formatPrice(change.priceChanged.to)}.`);
  if (change.quantityCapped) notes.push(`Only ${change.quantityCapped} left. Quantity updated.`);
  return notes.join(" ");
}

function CartRow({ item, change }: { item: CartItem; change?: ItemChange }) {
  const href = `/products/${item.productId}`;
  const unavailable = !!change?.unavailable;
  const note = changeNote(change);

  return (
    <li className="flex gap-4 py-5 first:pt-0 last:pb-0">
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={cn("relative size-20 shrink-0 overflow-hidden rounded-md bg-sage-light sm:size-24", unavailable && "opacity-50")}
      >
        <Image src={item.image} alt="" fill sizes="96px" className="object-contain p-2 mix-blend-multiply" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <Link
              href={href}
              className={cn("line-clamp-2 rounded-sm text-sm font-medium text-text hover:text-primary sm:text-base", focusRing)}
            >
              {item.title}
            </Link>
            <Price price={item.price} priceAfterDiscount={item.priceAfterDiscount} />
          </div>
          <button
            type="button"
            onClick={() => remove(item.productId)}
            aria-label={`Remove ${item.title}`}
            className={cn("shrink-0 rounded-full p-2 text-text-muted transition-colors hover:bg-sage-light hover:text-danger", focusRing)}
          >
            <Trash2 aria-hidden="true" className="size-4.5" />
          </button>
        </div>

        {note && (
          <p className={cn("flex items-start gap-1.5 text-xs", unavailable ? "text-danger" : "text-text-muted")}>
            <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" />
            {note}
          </p>
        )}

        {!unavailable && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <QuantityStepper
              size="sm"
              value={item.quantity}
              max={Math.max(1, item.stock)}
              onChange={(q) => updateQuantity(item.productId, q)}
              label={`Quantity for ${item.title}`}
            />
            <p className="text-base font-semibold text-text">
              <span className="sr-only">Line total </span>
              {formatPrice(unitPrice(item) * item.quantity)}
            </p>
          </div>
        )}
      </div>
    </li>
  );
}

/* ----------------------------- Summary ----------------------------- */

function Summary({ items, onConfirm }: { items: CartItem[]; onConfirm: () => void }) {
  const { subtotal, shipping, total, freeShipping, remainingForFree } = cartTotals(items);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <Card className="flex flex-col gap-4 p-6">
      <h2 className="text-xl">Order summary</h2>

      <dl className="flex flex-col gap-2.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-text-muted">Subtotal</dt>
          <dd className="font-medium text-text">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-text-muted">Shipping</dt>
          <dd className={cn("font-medium", freeShipping ? "text-primary" : "text-text")}>
            {freeShipping ? "Free" : formatPrice(shipping)}
          </dd>
        </div>
      </dl>

      {!freeShipping && subtotal > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-text-muted">
            Add <span className="font-semibold text-text">{formatPrice(remainingForFree)}</span> more for free shipping
          </p>
          <div
            role="progressbar"
            aria-label="Progress to free shipping"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-1.5 overflow-hidden rounded-full bg-sage-light"
          >
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <div className="flex justify-between border-t border-border pt-4">
        <span className="font-semibold text-text">Total</span>
        <span className="text-xl font-semibold text-text">{formatPrice(total)}</span>
      </div>

      <Button size="lg" className="w-full" onClick={onConfirm} disabled={items.length === 0}>
        Confirm order
      </Button>
    </Card>
  );
}

/* ------------------------------ States ----------------------------- */

function EmptyCart() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-16 text-center">
      <ShoppingCart aria-hidden="true" className="size-10 text-sage" strokeWidth={1.5} />
      <h2 className="text-xl">Your cart is empty</h2>
      <p className="text-sm text-text-muted">Find something you&apos;ll love.</p>
      <Link href="/products" className={buttonStyles({ className: "mt-2" })}>
        Start shopping
      </Link>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]" aria-busy="true">
      <Card className="flex flex-col gap-5 p-6">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="size-20 sm:size-24" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-2 h-9 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </Card>
      <Skeleton className="h-72 rounded-lg" />
    </div>
  );
}

/* ------------------------------- View ------------------------------ */

export default function CartView() {
  const items = useCart();
  const hydrated = useHydrated();
  const session = useSession();
  const router = useRouter();
  const [changes, setChanges] = useState<Record<string, ItemChange>>({});
  const [dialog, setDialog] = useState<"checkout" | "clear" | null>(null);
  const refreshed = useRef(false);

  // Once per visit: refresh prices and stock so the cart is never stale.
  useEffect(() => {
    if (!hydrated || refreshed.current || session.status === "unknown") return;
    if (getItems().length === 0 && session.status === "guest") return;
    refreshed.current = true;
    refreshCartData()
      .then(setChanges)
      .catch(() => {
        // Offline or API down: keep showing what we have.
      });
  }, [hydrated, session.status]);

  if (!hydrated) return <CartSkeleton />;
  if (items.length === 0) return <EmptyCart />;

  const available = items.filter((i) => !changes[i.productId]?.unavailable);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4 border-b border-border pb-4">
            <p className="text-sm text-text-muted">
              {count} {count === 1 ? "item" : "items"}
            </p>
            <Button variant="ghost" size="sm" onClick={() => setDialog("clear")}>
              Clear cart
            </Button>
          </div>
          <ul className="flex flex-col divide-y divide-border">
            {items.map((item) => (
              <CartRow key={item.productId} item={item} change={changes[item.productId]} />
            ))}
          </ul>
        </Card>

        <div className="lg:sticky lg:top-24">
          <Summary
            items={available}
            onConfirm={() => (session.status === "user" ? router.push("/checkout") : setDialog("checkout"))}
          />
        </div>
      </div>

      <Dialog
        open={dialog === "checkout"}
        onClose={() => setDialog(null)}
        title="Almost there"
        description="Create an account or log in to place your order. Your cart will be saved."
      >
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href="/signup?redirect=/checkout" className={buttonStyles({ className: "sm:flex-1" })}>
            Sign up
          </Link>
          <Link href="/login?redirect=/checkout" className={buttonStyles({ variant: "outline", className: "sm:flex-1" })}>
            Log in
          </Link>
        </div>
      </Dialog>

      <Dialog
        open={dialog === "clear"}
        onClose={() => setDialog(null)}
        title="Clear your cart?"
        description="This removes all items from your cart."
      >
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setDialog(null)}>
            Keep items
          </Button>
          <Button
            onClick={() => {
              clear();
              setDialog(null);
            }}
          >
            Clear cart
          </Button>
        </div>
      </Dialog>
    </>
  );
}
