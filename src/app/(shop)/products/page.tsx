import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import ActiveFilters from "@/components/products/ActiveFilters";
import FilterBar from "@/components/products/FilterBar";
import Pagination from "@/components/products/Pagination";
import ProductGrid, { ProductGridSkeleton } from "@/components/ProductGrid";
import { buttonStyles } from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import { getBrands, getCategories, getProducts, getSubCategories } from "@/lib/api";
import {
  hasFilters,
  PAGE_SIZE,
  parseFilters,
  productsHref,
  type ProductFilters,
  type SearchParams,
} from "@/lib/productParams";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = { title: "Shop" };

/* ------------------------------ Results ------------------------------ */

function EmptyState({ filters }: { filters: ProductFilters }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-16 text-center">
      <SearchX aria-hidden="true" className="size-10 text-sage" strokeWidth={1.5} />
      <h2 className="text-xl">No products found</h2>
      <p className="max-w-sm text-sm text-text-muted">
        Try removing a filter or searching for something else.
      </p>
      {hasFilters(filters) && (
        <Link href="/products" className={buttonStyles({ className: "mt-2" })}>
          Clear filters
        </Link>
      )}
    </div>
  );
}

async function Results({ filters }: { filters: ProductFilters }) {
  const page = filters.page ?? 1;
  const { results, metadata, data } = await getProducts({ ...filters, page, limit: PAGE_SIZE });

  if (results === 0) return <EmptyState filters={filters} />;

  if (data.length === 0) {
    // e.g. ?page=99 after the result set shrank
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-text-muted">This page is empty.</p>
        <Link href={productsHref(filters, { page: 1 })} className={buttonStyles({ variant: "outline" })}>
          Go to first page
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-text-muted" aria-live="polite">
        {results.toLocaleString("en-US")} {results === 1 ? "product" : "products"}
      </p>
      <ProductGrid products={data} priority reveal={false} />
      <Pagination filters={filters} current={page} total={metadata.numberOfPages} />
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-5 w-24" />
      <ProductGridSkeleton count={PAGE_SIZE} />
    </div>
  );
}

/* ------------------------------- Page ------------------------------- */

async function ProductsView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseFilters(await searchParams);

  // Cached for days, so these are cheap. If they fail, filters still work by id.
  const [categories, brands, subcategories] = await Promise.all([
    getCategories().then((r) => r.data).catch(() => []),
    getBrands().then((r) => r.data).catch(() => []),
    getSubCategories().then((r) => r.data).catch(() => []),
  ]);

  const names = {
    category: categories.find((c) => c._id === filters.category)?.name,
    subcategory: subcategories.find((s) => s._id === filters.subcategory)?.name,
    brand: brands.find((b) => b._id === filters.brand)?.name,
  };

  const title = filters.keyword
    ? `Results for “${filters.keyword}”`
    : (names.subcategory ?? names.category ?? names.brand ?? (filters.offers ? "Offers" : "All products"));

  return (
    <>
      <header className="flex flex-col gap-4">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        <FilterBar
          filters={filters}
          categories={categories.map((c) => ({ id: c._id, name: c.name }))}
          brands={brands
            .map((b) => ({ id: b._id, name: b.name }))
            .sort((a, b) => a.name.localeCompare(b.name))}
        />
        <ActiveFilters filters={filters} names={names} />
      </header>

      {/* Keyed by the URL so the skeleton shows on every filter change */}
      <Suspense key={productsHref(filters, { page: filters.page })} fallback={<ResultsSkeleton />}>
        <Results filters={filters} />
      </Suspense>
    </>
  );
}

function PageSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-56" />
        <div className="flex gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-24 rounded-full" />
          ))}
        </div>
      </div>
      <ResultsSkeleton />
    </>
  );
}

export default function ProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <PageTransition>
      <Container className="flex flex-col gap-6 py-8">
        <Suspense fallback={<PageSkeleton />}>
          <ProductsView searchParams={searchParams} />
        </Suspense>
      </Container>
    </PageTransition>
  );
}
