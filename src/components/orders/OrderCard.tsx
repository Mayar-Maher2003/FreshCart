import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { cn, focusRing } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { addressLine, itemsSubtotal, orderDate, paymentLabel } from "@/lib/orderFormat";
import type { Order } from "@/lib/types";

const PREVIEW = 3;

function Thumb({ src, className }: { src: string; className?: string }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-md border border-surface warm-glass", className)}>
      <Image src={src} alt="" fill sizes="64px" className="product-tone object-contain p-1 mix-blend-multiply" />
    </span>
  );
}

/** One order: a summary row that expands (native <details>) into items, address and prices. */
export default function OrderCard({ order }: { order: Order }) {
  const items = order.cartItems.filter((i) => i.product);
  const extra = items.length - PREVIEW;
  const subtotal = itemsSubtotal(order);
  const count = order.cartItems.reduce((sum, i) => sum + i.count, 0);

  return (
    <details className="group rounded-lg border border-border bg-surface shadow-sm transition-shadow open:shadow-md">
      <summary
        className={cn(
          "flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-4 rounded-lg p-5 [&::-webkit-details-marker]:hidden",
          focusRing,
        )}
      >
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-heading text-lg font-semibold text-text">Order #{order.id}</span>
            <span className="text-sm text-text-muted">{orderDate(order)}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant={order.isPaid ? "primary" : "neutral"}>{order.isPaid ? "Paid" : "Not paid"}</Badge>
            <Badge variant={order.isDelivered ? "sage" : "neutral"}>{order.isDelivered ? "Delivered" : "On the way"}</Badge>
          </div>
          <p className="text-sm text-text-muted">{paymentLabel(order)}</p>
        </div>

        <div className="flex items-center" aria-hidden="true">
          {items.slice(0, PREVIEW).map((item, i) => (
            <Thumb key={item._id} src={item.product!.imageCover} className={cn("size-12 sm:size-14", i > 0 && "-ml-3")} />
          ))}
          {extra > 0 && (
            <span className="-ml-3 flex size-12 items-center justify-center rounded-md border border-surface bg-sage-light text-xs font-semibold text-text sm:size-14">
              +{extra}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <div className="text-right">
            <p className="text-lg font-semibold text-text">{formatPrice(order.totalOrderPrice)}</p>
            <p className="text-xs text-text-muted">
              {count} {count === 1 ? "item" : "items"}
            </p>
          </div>
          <ChevronDown
            aria-hidden="true"
            className="size-5 text-text-muted transition-transform duration-(--duration-base) group-open:rotate-180"
          />
          <span className="sr-only">Show details</span>
        </div>
      </summary>

      <div className="grid gap-6 border-t border-border p-5 md:grid-cols-[1fr_17rem]">
        <ul className="flex flex-col gap-3" aria-label="Items">
          {order.cartItems.map((item) => (
            <li key={item._id} className="flex items-center gap-3">
              {item.product ? (
                <Thumb src={item.product.imageCover} className="size-14" />
              ) : (
                <span className="size-14 shrink-0 rounded-md warm-glass" />
              )}
              <div className="flex min-w-0 flex-1 flex-col">
                {item.product ? (
                  <Link
                    href={`/products/${item.product._id}`}
                    className={cn("line-clamp-2 w-fit rounded-sm text-sm text-text hover:text-primary", focusRing)}
                  >
                    {item.product.title}
                  </Link>
                ) : (
                  <span className="text-sm text-text-muted">No longer sold</span>
                )}
                <span className="text-xs text-text-muted">
                  {item.count} × {formatPrice(item.price)}
                </span>
              </div>
              <span className="shrink-0 text-sm font-medium text-text">{formatPrice(item.price * item.count)}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h3 className="font-sans text-sm font-semibold">Delivery address</h3>
            <p className="text-sm text-text-muted">{addressLine(order) || "—"}</p>
          </div>

          <dl className="flex flex-col gap-2 rounded-lg bg-sage-light p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-muted">Subtotal</dt>
              <dd className="text-text">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-muted">Delivery</dt>
              <dd className="text-text">{order.shippingPrice > 0 ? formatPrice(order.shippingPrice) : "Free"}</dd>
            </div>
            {order.taxPrice > 0 && (
              <div className="flex justify-between">
                <dt className="text-text-muted">Tax</dt>
                <dd className="text-text">{formatPrice(order.taxPrice)}</dd>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-border pt-2 font-semibold text-text">
              <dt>Total</dt>
              <dd>{formatPrice(order.totalOrderPrice)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </details>
  );
}
