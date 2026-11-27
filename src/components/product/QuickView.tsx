"use client";

import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { useState } from "react";
import AddToCartButton from "@/components/cart/AddToCartButton";
import QuantityStepper from "@/components/cart/QuantityStepper";
import WishlistButton from "@/components/cart/WishlistButton";
import Price from "@/components/Price";
import Stars from "@/components/Stars";
import Dialog from "@/components/ui/Dialog";
import Skeleton from "@/components/ui/Skeleton";
import { getProductsByIds } from "@/lib/actions";
import { cn, focusRing } from "@/lib/cn";
import { toSnapshot } from "@/lib/snapshot";
import type { Product } from "@/lib/types";
import Gallery from "./Gallery";
import MorphLink from "./MorphLink";

const LOW_STOCK = 10;

/** What the card already has, so the dialog can render instantly. */
export type QuickViewPreview = Pick<
  Product,
  "_id" | "title" | "imageCover" | "price" | "priceAfterDiscount" | "quantity" | "ratingsAverage" | "ratingsQuantity"
> & { brand?: { _id: string; name: string } };

type Details = { images: string[]; description: string; fresh: Product };

/** API descriptions are "Label<tab>Value" lines; join them into one readable run of text. */
function readable(text: string) {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/\t+/g, ": ").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" · ");
}

function QuickViewContent({
  preview,
  details,
  failed,
  onLeave,
}: {
  preview: QuickViewPreview;
  details: Details | null;
  failed: boolean;
  /** Leaving for the product page: close, so Back returns to the page without the dialog. */
  onLeave: () => void;
}) {
  // Fresh data wins once it arrives (price and stock may have changed).
  const product = details?.fresh ?? preview;
  const snapshot = toSnapshot(product);
  const [quantity, setQuantity] = useState(1);
  const titleId = `quick-view-title-${preview._id}`;
  const stock = product.quantity;
  const loading = !details && !failed;
  const href = `/products/${preview._id}`;
  const reviews = product.ratingsQuantity;

  return (
    // Mobile: room at the top for the close button. sm+: 32px padding, two equal columns, 32px gap.
    <div className="grid gap-6 p-5 pt-16 sm:grid-cols-2 sm:gap-8 sm:p-8">
      <div className="flex flex-col gap-2">
        <Gallery images={details?.images ?? [preview.imageCover]} title={preview.title} compact />
        {loading && (
          <div className="grid grid-cols-4 gap-2" aria-hidden="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="aspect-square w-full" />
            ))}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-2">
          {/* Heart sits top-right, beside the dialog's close button on sm+ */}
          <div className="flex min-h-10 items-center justify-between gap-3 sm:mr-12">
            {preview.brand ? (
              <Link
                href={`/products?brand=${preview.brand._id}`}
                className={cn(
                  "rounded-sm text-xs font-medium uppercase tracking-wider text-text-muted hover:text-primary",
                  focusRing,
                )}
              >
                {preview.brand.name}
              </Link>
            ) : (
              <span />
            )}
            <WishlistButton
              snapshot={snapshot}
              iconClassName="size-5"
              className="size-10 shrink-0 border border-border bg-surface hover:bg-sage-light"
            />
          </div>

          <h2 id={titleId} className="line-clamp-2 text-2xl leading-tight">
            {preview.title}
          </h2>

          <div className="flex items-center gap-2 whitespace-nowrap text-sm text-text-muted">
            <Stars value={product.ratingsAverage} className="size-4" />
            <span>
              {product.ratingsAverage.toFixed(1)} · {reviews.toLocaleString("en-US")} {reviews === 1 ? "review" : "reviews"}
            </span>
          </div>
        </div>

        <Price price={product.price} priceAfterDiscount={product.priceAfterDiscount} size="lg" showBadge />

        {loading ? (
          <div className="flex flex-col gap-2" aria-hidden="true">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          details && <p className="line-clamp-3 text-sm leading-relaxed text-text-muted">{readable(details.description)}</p>
        )}

        <div className="flex flex-col gap-3">
          {stock <= 0 ? (
            <p className="text-sm font-medium text-danger">Out of stock</p>
          ) : (
            stock <= LOW_STOCK && <p className="text-sm text-text-muted">Only {stock} left</p>
          )}

          {/* Stepper + button in one row; items-stretch keeps them the same height */}
          <div className="flex items-stretch gap-3">
            {stock > 0 && <QuantityStepper value={Math.min(quantity, stock)} max={stock} onChange={setQuantity} />}
            {/* The dialog stays open after adding; the toast confirms it. */}
            <AddToCartButton
              snapshot={snapshot}
              quantity={Math.min(quantity, Math.max(1, stock))}
              size="lg"
              className="min-w-0 flex-1"
            />
          </div>
        </div>

        {/* The image in view morphs into the product page gallery */}
        <MorphLink
          onClick={onLeave}
          href={href}
          className={cn(
            "inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium text-primary hover:text-primary-hover",
            focusRing,
          )}
        >
          View full details
          <ArrowRight aria-hidden="true" className="size-4" />
        </MorphLink>
      </div>
    </div>
  );
}

/**
 * Quick View button + dialog. The dialog is only mounted once opened.
 * trigger "icon": round eye button (touch, under the heart).
 * trigger "pill": glass "Quick view" pill over the image (desktop hover).
 */
export default function QuickView({
  preview,
  className,
  trigger = "icon",
}: {
  preview: QuickViewPreview;
  className?: string;
  trigger?: "icon" | "pill";
}) {
  const [open, setOpen] = useState(false);
  // 0 = never opened (dialog not mounted). Bumped on each open to reset the content.
  const [session, setSession] = useState(0);
  const [details, setDetails] = useState<Details | null>(null);
  const [failed, setFailed] = useState(false);

  const openDialog = () => {
    setSession((n) => n + 1);
    setOpen(true);
    if (details) return;
    setFailed(false);
    getProductsByIds([preview._id])
      .then((result) => {
        const fresh = result[preview._id];
        if (!fresh) return setFailed(true);
        setDetails({
          fresh,
          description: fresh.description,
          images: [...new Set([fresh.imageCover, ...fresh.images])],
        });
      })
      .catch(() => setFailed(true)); // keep the card's data; description just stays hidden
  };

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        aria-label={trigger === "icon" ? "Quick view" : undefined}
        aria-haspopup="dialog"
        className={cn(
          "flex items-center justify-center rounded-full transition-ui duration-(--duration-base) ease-out motion-safe:active:scale-95",
          trigger === "icon"
            ? "bg-surface text-text shadow-sm hover:text-primary"
            : "h-9 gap-1.5 bg-text/45 px-3.5 text-xs font-semibold text-background ring-1 ring-surface/25 backdrop-blur-md hover:bg-text/60",
          focusRing,
          className,
        )}
      >
        <Eye aria-hidden="true" className={trigger === "icon" ? "size-4.5" : "size-4"} />
        {trigger === "pill" && "Quick view"}
      </button>

      {session > 0 && (
        <Dialog open={open} onClose={() => setOpen(false)} labelledBy={`quick-view-title-${preview._id}`}
          size="lg"
          sheet
          closeClassName="sm:right-8 sm:top-8"
        >
          {/* Stays mounted while the dialog animates closed; a new key on each open
              resets it, so the quantity starts at 1 every time */}
          <QuickViewContent
            key={session}
            preview={preview}
            details={details}
            failed={failed}
            onLeave={() => setOpen(false)}
          />
        </Dialog>
      )}
    </>
  );
}
