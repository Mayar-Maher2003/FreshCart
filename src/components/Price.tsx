import Badge from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { SHOW_DISCOUNTS } from "@/lib/config";
import { discountPercent, formatPrice } from "@/lib/format";

/** On sale = discounted AND discounts are shown (lib/config). Drives badges and crossed-out prices everywhere. */
export function isOnSale(price: number, priceAfterDiscount?: number): priceAfterDiscount is number {
  return SHOW_DISCOUNTS && priceAfterDiscount !== undefined && priceAfterDiscount < price;
}

/** Current price, plus old price struck through (and optional badge) when on sale. */
export default function Price({
  price,
  priceAfterDiscount,
  size = "md",
  showBadge = false,
  className,
}: {
  price: number;
  priceAfterDiscount?: number;
  /** md: compact rows · card: product cards (larger, bold) · lg: Quick View · xl: product page */
  size?: "md" | "card" | "lg" | "xl";
  showBadge?: boolean;
  className?: string;
}) {
  const onSale = isOnSale(price, priceAfterDiscount);
  const current = cn(
    // card: bold primary; one size smaller on narrow cards (the card is an @container).
    size === "card" ? "font-bold text-primary" : "font-semibold text-text",
    { md: "text-base", card: "text-base @[14rem]:text-lg", lg: "text-2xl", xl: "text-3xl" }[size],
  );
  const old = cn("text-text-muted", size === "md" || size === "card" ? "text-xs" : "text-base");

  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      {onSale ? (
        <>
          <span className={current}>
            <span className="sr-only">Sale price </span>
            {formatPrice(priceAfterDiscount)}
          </span>
          <s className={old}>
            <span className="sr-only">Original price </span>
            {formatPrice(price)}
          </s>
          {showBadge && <Badge variant="danger">-{discountPercent(price, priceAfterDiscount)}%</Badge>}
        </>
      ) : (
        <span className={current}>{formatPrice(price)}</span>
      )}
    </div>
  );
}
