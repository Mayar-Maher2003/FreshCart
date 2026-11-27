import { Suspense } from "react";
import BrandLogo from "@/components/BrandLogo";
import ScrollRow from "@/components/ui/ScrollRow";
import CategoryRow, { CategoryRowSkeleton } from "@/components/CategoryRow";
import Hero from "@/components/hero/Hero";
import PageTransition from "@/components/motion/PageTransition";
import Reveal from "@/components/motion/Reveal";
import ProductGrid, { ProductGridSkeleton } from "@/components/ProductGrid";
import SectionHeader from "@/components/SectionHeader";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import { getBrands, getCategories, getProducts } from "@/lib/api";
import { productsHref, type ProductFilters } from "@/lib/productParams";
import type { Category } from "@/lib/types";

async function loadCategories(): Promise<Category[]> {
  try {
    return (await getCategories()).data;
  } catch {
    return [];
  }
}

const idOf = (categories: Category[], slug: string) =>
  categories.find((c) => c.slug === slug)?._id;

/* ------------------------------- Sections ------------------------------- */

async function HeroSection() {
  const categories = await loadCategories();
  const link = (slug: string) => productsHref({ category: idOf(categories, slug) });
  return (
    <Hero
      links={{
        fashion: link("women's-fashion"),
        electronics: link("electronics"),
        beauty: link("beauty-and-health"),
        offers: productsHref({ offers: true }),
        all: "/products",
      }}
    />
  );
}

async function Categories() {
  const categories = await loadCategories();
  if (categories.length === 0) return null;
  return (
    <section>
      <SectionHeader align="center" eyebrow="Explore" title="Shop by category" href="/categories" linkLabel="All categories" />
      <CategoryRow categories={categories} />
    </section>
  );
}

async function ProductSection({ eyebrow, title, filters }: { eyebrow: string; title: string; filters: ProductFilters }) {
  let products;
  try {
    products = (await getProducts({ ...filters, limit: 8 })).data;
  } catch {
    return null; // A failed section just hides; the rest of the page still works.
  }
  if (products.length === 0) return null;

  return (
    <section>
      <SectionHeader align="center" eyebrow={eyebrow} title={title} href={productsHref(filters)} />
      <ProductGrid products={products} />
    </section>
  );
}

/** Category sections resolve their ids from the API, so nothing is hardcoded. */
async function CategorySection({ eyebrow, title, slug }: { eyebrow: string; title: string; slug: string }) {
  const id = idOf(await loadCategories(), slug);
  if (!id) return null;
  return <ProductSection eyebrow={eyebrow} title={title} filters={{ category: id }} />;
}

/** Each logo on its light chip inside a soft charcoal frame (the API logos have light backgrounds). */
async function Brands() {
  let brands;
  try {
    brands = (await getBrands()).data.slice(0, 12);
  } catch {
    return null;
  }
  return (
    <section>
      <SectionHeader align="center" eyebrow="Trusted" title="Brands we love" href="/brands" linkLabel="All brands" />
      <ScrollRow className="-mx-4 sm:mx-0" label="brands">
      <Reveal
        as="ul"
        stagger
        data-scroll-row
        data-lenis-prevent-horizontal
        className="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:scroll-px-0 sm:px-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible"
      >
        {brands.map((brand) => (
          <li key={brand._id} className="w-36 shrink-0 snap-start lg:w-auto">
            <BrandLogo brand={brand} variant="framed" />
          </li>
        ))}
      </Reveal>
      </ScrollRow>
    </section>
  );
}

function SectionSkeleton() {
  return (
    <div>
      <Skeleton className="mb-5 h-8 w-48" />
      <ProductGridSkeleton count={4} />
    </div>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function HomePage() {
  return (
    <PageTransition>
      <h1 className="sr-only">FreshCart: shop fashion, electronics, beauty and more</h1>

      {/* Streams in with the category links; the dark block keeps the space (and the ivory header readable). */}
      <Suspense fallback={<div className="h-svh min-h-[32rem] bg-forest short:min-h-[25rem]" />}>
        <HeroSection />
      </Suspense>

      <Container className="flex flex-col gap-16 py-12 md:gap-20 md:py-16">
        <Suspense fallback={<CategoryRowSkeleton />}>
          <Categories />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <ProductSection eyebrow="Just in" title="New arrivals" filters={{ sort: "-createdAt" }} />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <CategorySection eyebrow="Well connected" title="Electronics" slug="electronics" />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <CategorySection eyebrow="For her" title="Women's fashion" slug="women's-fashion" />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <Brands />
        </Suspense>
      </Container>
    </PageTransition>
  );
}
