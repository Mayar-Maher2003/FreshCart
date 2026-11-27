import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Eyebrow } from "@/components/SectionHeader";
import Container from "@/components/ui/Container";
import { getCategories, getSubCategories } from "@/lib/api";
import { getCategoryImage } from "@/lib/categoryImages";
import { cn, focusRing } from "@/lib/cn";
import type { Category, SubCategory } from "@/lib/types";
import PageTransition from "@/components/motion/PageTransition";
import Reveal from "@/components/motion/Reveal";

export const metadata: Metadata = { title: "Categories" };

/** Subcategory pills shown on a card; the rest are summed up as "+N". */
const MAX_PILLS = 3;

const pill = cn(
  "relative z-10 rounded-full bg-ivory/15 px-3 py-1.5 text-xs font-medium text-ivory ring-1 ring-ivory/20 backdrop-blur-md",
  "transition-ui duration-(--duration-base) hover:bg-ivory/25",
  focusRing,
);

type Sub = Pick<SubCategory, "_id" | "name">;

/**
 * Full-image card: the photo fills it, a dark gradient from the bottom keeps
 * the ivory text readable (AA checked over a white image up to ~40% of the
 * card height, where the pills end), "Shop now" opens the category.
 */
function CategoryCard({ category, subs }: { category: Category; subs: Sub[] }) {
  const href = `/products?category=${category._id}`;
  const shown = subs.slice(0, MAX_PILLS);
  const more = subs.length - shown.length;
  const image = getCategoryImage(category);

  return (
    <article className="group relative isolate flex aspect-4/5 flex-col justify-end overflow-hidden rounded-xl bg-forest shadow-card">
      {/* Our photos fill the card at their focus point. The API fallback is
          taller than the card and anchored to the top, so the label baked
          into the bottom of most API images falls outside the card. */}
      <div className={cn("absolute inset-x-0 top-0 -z-10", image.local ? "h-full" : "h-[118%]")}>
        <Image
          src={image.src}
          alt=""
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          style={{ objectPosition: image.focus }}
          className="object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-106"
        />
      </div>
      {/* Charcoal → deep green, transparent at the top. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-ink/95 via-forest/80 via-50% to-transparent to-85%"
      />

      <div className="flex flex-col gap-3 p-5">
        <h2 className="font-heading text-3xl leading-tight text-ivory">{category.name}</h2>

        {subs.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label={`${category.name} subcategories`}>
            {shown.map((sub) => (
              <li key={sub._id}>
                <Link href={`/products?subcategory=${sub._id}`} className={cn(pill, "block")}>
                  {sub.name}
                </Link>
              </li>
            ))}
            {more > 0 && (
              <li>
                <Link href={href} aria-label={`${more} more in ${category.name}`} className={cn(pill, "block")}>
                  +{more}
                </Link>
              </li>
            )}
          </ul>
        )}

        {/* Stretched: the whole card opens the category (the pills sit above it). */}
        <Link
          href={href}
          className={cn(
            "mt-1 flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-on-primary shadow-sm",
            "transition-ui duration-(--duration-base) hover:bg-primary-hover",
            "after:absolute after:inset-0 after:content-['']",
            focusRing,
          )}
        >
          Shop now<span className="sr-only">: {category.name}</span>
        </Link>
      </div>
    </article>
  );
}

export default async function CategoriesPage() {
  const [categories, subcategories] = await Promise.all([
    getCategories().then((r) => r.data),
    getSubCategories().then((r) => r.data).catch((): SubCategory[] => []),
  ]);

  const subsOf = (categoryId: string): Sub[] =>
    subcategories
      .filter((s) => s.category === categoryId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ _id, name }) => ({ _id, name }));

  return (
    <PageTransition>
      <Container className="py-8">
        <Eyebrow className="mb-2">Browse</Eyebrow>
        <h1 className="mb-2 text-3xl md:text-4xl">Categories</h1>
        <p className="mb-8 text-text-muted">Pick a category, or jump straight to what you need.</p>

        <Reveal as="ul" stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category._id}>
              <CategoryCard category={category} subs={subsOf(category._id)} />
            </li>
          ))}
        </Reveal>
      </Container>
    </PageTransition>
  );
}
