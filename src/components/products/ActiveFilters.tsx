import Link from "next/link";
import { X } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";
import { priceLabel, productsHref, SORT_OPTIONS, type ProductFilters } from "@/lib/productParams";

type Names = { category?: string; subcategory?: string; brand?: string };

/** Removable chips for each active filter, plus "Clear all". */
export default function ActiveFilters({ filters, names }: { filters: ProductFilters; names: Names }) {
  const chips: { label: string; href: string }[] = [];
  const add = (label: string, changes: Partial<ProductFilters>) =>
    chips.push({ label, href: productsHref(filters, changes) });

  if (filters.keyword) add(`“${filters.keyword}”`, { keyword: undefined });
  if (names.category) add(names.category, { category: undefined, subcategory: undefined });
  if (names.subcategory) add(names.subcategory, { subcategory: undefined });
  if (names.brand) add(names.brand, { brand: undefined });
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined)
    add(priceLabel(filters.minPrice, filters.maxPrice), { minPrice: undefined, maxPrice: undefined });
  if (filters.offers) add("On sale", { offers: undefined });
  const sort = SORT_OPTIONS.find((o) => o.value === filters.sort);
  if (sort) add(sort.label, { sort: undefined });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          scroll={false}
          aria-label={`Remove filter: ${chip.label}`}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full bg-sage px-3 text-sm font-medium text-text transition-colors hover:bg-sage-hover",
            focusRing,
          )}
        >
          {chip.label}
          <X aria-hidden="true" className="size-3.5" />
        </Link>
      ))}
      <Link
        href="/products"
        scroll={false}
        className={cn("ml-1 rounded-sm px-1 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline", focusRing)}
      >
        Clear all
      </Link>
    </div>
  );
}
