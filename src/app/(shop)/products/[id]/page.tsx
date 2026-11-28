import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MessageSquare, RotateCcw, Truck } from "lucide-react";
import WishlistButton from "@/components/cart/WishlistButton";
import Breadcrumb from "@/components/product/Breadcrumb";
import Reveal from "@/components/motion/Reveal";
import PageTransition from "@/components/motion/PageTransition";
import Description from "@/components/product/Description";
import Gallery from "@/components/product/Gallery";
import PurchasePanel from "@/components/product/PurchasePanel";
import ReviewList from "@/components/product/ReviewList";
import Price from "@/components/Price";
import ProductGrid, { ProductGridSkeleton } from "@/components/ProductGrid";
import SectionHeader from "@/components/SectionHeader";
import Stars from "@/components/Stars";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import { getProduct, getProducts } from "@/lib/api";
import { cn, focusRing } from "@/lib/cn";
import { productsHref } from "@/lib/productParams";
import { toSnapshot } from "@/lib/snapshot";
import type { ProductDetails } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

/** Unknown or malformed id -> 404 page. Other errors bubble to error.tsx. */
async function loadProduct(id: string): Promise<ProductDetails> {
  const product = await getProduct(id);
  if (!product) notFound();
  return product;
}

// Prerender the current catalog at build; newer products render on first visit.
export async function generateStaticParams() {
  try {
    const { data } = await getProducts({ limit: 50 });
    return data.map((p) => ({ id: p._id }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await loadProduct((await params).id);
  const description = product.description.replace(/\s+/g, " ").trim().slice(0, 155);
  return {
    title: product.title,
    description,
    openGraph: { title: product.title, description, images: [{ url: product.imageCover }] },
    twitter: { card: "summary_large_image", title: product.title, description, images: [product.imageCover] },
  };
}

/* ------------------------------ Sections ------------------------------ */

function Reviews({ product }: { product: ProductDetails }) {
  const reviews = [...(product.reviews ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = product.ratingsQuantity;

  return (
    <Reveal as="section" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="mb-6 text-2xl md:text-3xl">
        Reviews
      </h2>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
        <div className="flex flex-col gap-2">
          <p className="font-heading text-5xl font-semibold text-text">{product.ratingsAverage.toFixed(1)}</p>
          <Stars value={product.ratingsAverage} className="size-5" />
          <p className="text-sm text-text-muted">
            Based on {count.toLocaleString("en-US")} {count === 1 ? "rating" : "ratings"}
          </p>
          <Link
            href={`/login?redirect=${encodeURIComponent(`/products/${product._id}`)}`}
            className={cn("mt-2 w-fit rounded-sm text-sm text-text-muted underline underline-offset-4 hover:text-primary", focusRing)}
          >
            Log in to write a review
          </Link>
        </div>

        {reviews.length > 0 ? (
          <ReviewList reviews={reviews} />
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center">
            <MessageSquare aria-hidden="true" className="size-8 text-sage" strokeWidth={1.5} />
            <p className="font-medium text-text">No reviews yet</p>
            <p className="text-sm text-text-muted">Be the first to share your thoughts.</p>
          </div>
        )}
      </div>
    </Reveal>
  );
}

async function Related({ categoryId, excludeId }: { categoryId: string; excludeId: string }) {
  let products;
  try {
    products = (await getProducts({ category: categoryId, limit: 9 })).data
      .filter((p) => p._id !== excludeId)
      .slice(0, 8);
  } catch {
    return null;
  }
  if (products.length === 0) return null;

  return (
    <section>
      <SectionHeader eyebrow="More to love" title="You may also like" href={productsHref({ category: categoryId })} />
      <ProductGrid products={products} />
    </section>
  );
}

/* -------------------------------- Page -------------------------------- */

export default async function ProductPage({ params }: Props) {
  const product = await loadProduct((await params).id);
  const { _id, title, brand, category, subcategory, price, priceAfterDiscount } = product;
  const images = [...new Set([product.imageCover, ...product.images])];
  const sub = subcategory?.[0];
  const snapshot = toSnapshot(product);

  return (
    <PageTransition>
      <Container className="flex flex-col gap-14 pb-28 pt-6 lg:gap-20 lg:pb-12">
        <div className="flex flex-col gap-6">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: category.name, href: productsHref({ category: category._id }) },
              ...(sub ? [{ label: sub.name, href: productsHref({ subcategory: sub._id }) }] : []),
              { label: title },
            ]}
          />

          {/* Below lg: one centered column (36rem). Desktop: two columns. */}
          <div className="grid w-full gap-8 md:mx-auto md:max-w-xl lg:max-w-none lg:grid-cols-2 lg:gap-14">
            {/* Desktop: the square is capped so the gallery and its thumbnails fit the viewport. */}
            <div className="lg:w-[min(100%,calc(100svh-15rem))]">
              <Reveal immediate>
                <Gallery images={images} title={title} />
              </Reveal>
            </div>

            {/* Info blocks fade up one after another (the mobile sticky bar is skipped) */}
            <Reveal stagger immediate delay={0.1} className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                {brand && (
                  <Link
                    href={productsHref({ brand: brand._id })}
                    className={cn("w-fit rounded-sm text-sm font-medium text-text-muted hover:text-primary", focusRing)}
                  >
                    {brand.name}
                  </Link>
                )}

                <div className="flex items-start justify-between gap-4">
                  <h1 className="text-3xl md:text-4xl">{title}</h1>
                  <WishlistButton
                    snapshot={snapshot}
                    iconClassName="size-5"
                    className="size-11 shrink-0 border border-border bg-surface hover:bg-sage-light"
                  />
                </div>

                <a
                  href="#reviews"
                  className={cn("flex w-fit items-center gap-2 rounded-sm text-sm text-text-muted hover:text-primary", focusRing)}
                >
                  <Stars value={product.ratingsAverage} className="size-4" />
                  <span>
                    {product.ratingsAverage.toFixed(1)} ({product.ratingsQuantity.toLocaleString("en-US")} reviews)
                  </span>
                </a>
              </div>

              <Price price={price} priceAfterDiscount={priceAfterDiscount} size="xl" showBadge />

              <Description text={product.description} />

              <PurchasePanel snapshot={snapshot} />

              <ul className="flex flex-col gap-3 rounded-lg bg-sage-light p-4 text-sm text-text">
                <li className="flex items-center gap-3">
                  <Truck aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  Free delivery on every order
                </li>
                <li className="flex items-center gap-3">
                  <RotateCcw aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  Easy 14-day returns
                </li>
              </ul>
            </Reveal>
          </div>
        </div>

        <Reviews product={product} />

        <Suspense
          fallback={
            <div>
              <Skeleton className="mb-5 h-8 w-56" />
              <ProductGridSkeleton count={4} />
            </div>
          }
        >
          <Related categoryId={category._id} excludeId={_id} />
        </Suspense>
      </Container>
    </PageTransition>
  );
}
