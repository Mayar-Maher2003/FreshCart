"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Tag } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import Button from "@/components/ui/Button";
import ScrollRow from "@/components/ui/ScrollRow";
import { cn, focusRing } from "@/lib/cn";
import { SHOW_DISCOUNTS } from "@/lib/config";
import {
  PRICE_RANGES,
  SORT_OPTIONS,
  priceLabel,
  productsHref,
  type ProductFilters,
} from "@/lib/productParams";
import FilterChip, { chipClass } from "./FilterChip";

type Option = { id: string; name: string };

type FilterBarProps = {
  filters: ProductFilters;
  categories: Option[];
  brands: Option[];
};

function OptionLink({
  href,
  selected,
  onClick,
  children,
}: {
  href: string;
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      prefetch={false}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex min-h-11 items-center justify-between gap-3 rounded-md px-3 text-sm transition-ui hover:bg-sage-light",
        focusRing,
        selected ? "font-semibold text-primary" : "text-text",
      )}
    >
      {children}
      {selected && <Check aria-hidden="true" className="size-4 shrink-0" />}
    </Link>
  );
}

function OptionList({ children }: { children: ReactNode }) {
  return <div className="flex max-h-80 flex-col overflow-y-auto overscroll-contain">{children}</div>;
}

function PriceForm({ filters, onDone }: { filters: ProductFilters; onDone: () => void }) {
  const router = useRouter();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const num = (key: string) => {
      const value = String(data.get(key) ?? "").trim();
      const n = Number(value);
      return value !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
    };
    let min = num("minPrice");
    let max = num("maxPrice");
    if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
    onDone();
    router.push(productsHref(filters, { minPrice: min, maxPrice: max }), { scroll: false });
  };

  const field =
    "h-11 w-full rounded-md border border-border bg-surface px-3 text-base text-text placeholder:text-text-muted outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";

  return (
    <form onSubmit={onSubmit} className="mt-2 border-t border-border px-1 pt-3">
      <p className="mb-2 px-2 text-xs font-medium text-text-muted">Custom range (EGP)</p>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="price-min">Minimum price</label>
        <input id="price-min" name="minPrice" type="number" inputMode="numeric" min={0} placeholder="Min" defaultValue={filters.minPrice} className={field} />
        <span aria-hidden="true" className="text-text-muted">–</span>
        <label className="sr-only" htmlFor="price-max">Maximum price</label>
        <input id="price-max" name="maxPrice" type="number" inputMode="numeric" min={0} placeholder="Max" defaultValue={filters.maxPrice} className={field} />
      </div>
      <Button type="submit" size="sm" className="mt-3 w-full">
        Apply
      </Button>
    </form>
  );
}

export default function FilterBar({ filters, categories, brands }: FilterBarProps) {
  const selectedCategory = categories.find((c) => c.id === filters.category);
  const selectedBrand = brands.find((b) => b.id === filters.brand);
  const selectedSort = SORT_OPTIONS.find((o) => o.value === filters.sort);
  const hasPrice = filters.minPrice !== undefined || filters.maxPrice !== undefined;

  return (
    <ScrollRow className="-mx-4 sm:mx-0" label="filters">
    <div
      role="group"
      aria-label="Filter products"
      // Sideways chip swipes stay native; vertical wheel still scrolls the page smoothly.
      data-lenis-prevent-horizontal
      data-scroll-row
      className="flex gap-2 overflow-x-auto px-4 py-1 scrollbar-none sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      <FilterChip label={selectedCategory?.name ?? "Category"} active={!!selectedCategory}>
        {(close) => (
          <OptionList>
            <OptionLink
              href={productsHref(filters, { category: undefined, subcategory: undefined })}
              selected={!filters.category}
              onClick={close}
            >
              All categories
            </OptionLink>
            {categories.map((c) => (
              <OptionLink
                key={c.id}
                href={productsHref(filters, { category: c.id, subcategory: undefined })}
                selected={c.id === filters.category}
                onClick={close}
              >
                {c.name}
              </OptionLink>
            ))}
          </OptionList>
        )}
      </FilterChip>

      <FilterChip label={selectedBrand?.name ?? "Brand"} active={!!selectedBrand}>
        {(close) => (
          <OptionList>
            <OptionLink href={productsHref(filters, { brand: undefined })} selected={!filters.brand} onClick={close}>
              All brands
            </OptionLink>
            {brands.map((b) => (
              <OptionLink
                key={b.id}
                href={productsHref(filters, { brand: b.id })}
                selected={b.id === filters.brand}
                onClick={close}
              >
                {b.name}
              </OptionLink>
            ))}
          </OptionList>
        )}
      </FilterChip>

      <FilterChip label={hasPrice ? priceLabel(filters.minPrice, filters.maxPrice) : "Price"} active={hasPrice}>
        {(close) => (
          <>
            <OptionList>
              <OptionLink
                href={productsHref(filters, { minPrice: undefined, maxPrice: undefined })}
                selected={!hasPrice}
                onClick={close}
              >
                Any price
              </OptionLink>
              {PRICE_RANGES.map((r) => (
                <OptionLink
                  key={r.label}
                  href={productsHref(filters, { minPrice: r.min, maxPrice: r.max })}
                  selected={filters.minPrice === r.min && filters.maxPrice === r.max}
                  onClick={close}
                >
                  {r.label} EGP
                </OptionLink>
              ))}
            </OptionList>
            <PriceForm filters={filters} onDone={close} />
          </>
        )}
      </FilterChip>

      <FilterChip label={selectedSort ? `Sort: ${selectedSort.label}` : "Sort"} active={!!selectedSort}>
        {(close) => (
          <OptionList>
            <OptionLink href={productsHref(filters, { sort: undefined })} selected={!filters.sort} onClick={close}>
              Recommended
            </OptionLink>
            {SORT_OPTIONS.map((o) => (
              <OptionLink
                key={o.value}
                href={productsHref(filters, { sort: o.value })}
                selected={o.value === filters.sort}
                onClick={close}
              >
                {o.label}
              </OptionLink>
            ))}
          </OptionList>
        )}
      </FilterChip>

      {SHOW_DISCOUNTS && (
        <Link
          href={productsHref(filters, { offers: filters.offers ? undefined : true })}
          scroll={false}
          aria-current={filters.offers ? "true" : undefined}
          className={chipClass(!!filters.offers)}
        >
          <Tag aria-hidden="true" className="size-4" />
          On sale
        </Link>
      )}
    </div>
    </ScrollRow>
  );
}
