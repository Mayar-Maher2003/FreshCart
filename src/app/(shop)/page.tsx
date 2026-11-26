import { Suspense } from "react";
import BrandLogo from "@/components/BrandLogo";
import CategoryRow, { CategoryRowSkeleton } from "@/components/CategoryRow";
import AutoPlaySlider from "@/components/heroSwiper";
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

async function Hero() {
  const categories = await loadCategories();
  const link = (slug: string) => productsHref({ category: idOf(categories, slug) });
  return (
    <AutoPlaySlider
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
      <SectionHeader title="Shop by category" href="/categories" linkLabel="All categories" />
      <CategoryRow categories={categories} />
    </section>
  );
}

async function ProductSection({ title, filters }: { title: string; filters: ProductFilters }) {
  let products;
  try {
    products = (await getProducts({ ...filters, limit: 8 })).data;
  } catch {
    return null; // A failed section just hides; the rest of the page still works.
  }
  if (products.length === 0) return null;

  return (
    <section>
      <SectionHeader title={title} href={productsHref(filters)} />
      <ProductGrid products={products} />
    </section>
  );
}

/** Category sections resolve their ids from the API, so nothing is hardcoded. */
async function CategorySection({ title, slug }: { title: string; slug: string }) {
  const id = idOf(await loadCategories(), slug);
  if (!id) return null;
  return <ProductSection title={title} filters={{ category: id }} />;
}

async function Brands() {
  let brands;
  try {
    brands = (await getBrands()).data.slice(0, 12);
  } catch {
    return null;
  }
  return (
    <section>
      <SectionHeader title="Popular brands" href="/brands" linkLabel="All brands" />
      <Reveal
        as="ul"
        stagger
        data-lenis-prevent-horizontal
        className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible"
      >
        {brands.map((brand) => (
          <li key={brand._id} className="w-32 shrink-0 snap-start lg:w-auto">
            <BrandLogo brand={brand} />
          </li>
        ))}
      </Reveal>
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

      {/* Streams in with the category links; the skeleton keeps the space. */}
      <Suspense
        fallback={
          <Container className="py-6">
            <Skeleton className="h-82 rounded-xl md:h-102" />
          </Container>
        }
      >
        <Hero />
      </Suspense>

      <Container className="flex flex-col gap-14 py-8 md:gap-16">
        <Suspense fallback={<CategoryRowSkeleton />}>
          <Categories />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <ProductSection title="New arrivals" filters={{ sort: "-createdAt" }} />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <CategorySection title="Electronics" slug="electronics" />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <CategorySection title="Women's fashion" slug="women's-fashion" />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <Brands />
        </Suspense>
      </Container>
    </PageTransition>
  );
}
