import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";
import { productsHref, type ProductFilters } from "@/lib/productParams";

/** Page numbers to show: first, last, and current ±1, with gaps as null. */
function pageList(current: number, total: number): (number | null)[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
}

const item = cn(
  "inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-medium transition-colors",
  focusRing,
);

export default function Pagination({
  filters,
  current,
  total,
}: {
  filters: ProductFilters;
  current: number;
  total: number;
}) {
  if (total <= 1) return null;
  const href = (page: number) => productsHref(filters, { page });

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      {current > 1 ? (
        <Link href={href(current - 1)} className={cn(item, "text-text hover:bg-sage-light")}>
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Previous</span>
          <span className="sr-only sm:hidden">Previous page</span>
        </Link>
      ) : (
        <span className={cn(item, "text-text-muted opacity-50")} aria-hidden="true">
          <ChevronLeft className="size-4" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}

      {pageList(current, total).map((page, i) =>
        page === null ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-text-muted">
            …
          </span>
        ) : (
          <Link
            key={page}
            href={href(page)}
            aria-current={page === current ? "page" : undefined}
            aria-label={`Page ${page}`}
            className={cn(
              item,
              page === current ? "bg-primary text-on-primary" : "text-text hover:bg-sage-light",
            )}
          >
            {page}
          </Link>
        ),
      )}

      {current < total ? (
        <Link href={href(current + 1)} className={cn(item, "text-text hover:bg-sage-light")}>
          <span className="hidden sm:inline">Next</span>
          <span className="sr-only sm:hidden">Next page</span>
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span className={cn(item, "text-text-muted opacity-50")} aria-hidden="true">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
