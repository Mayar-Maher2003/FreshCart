import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SubcategoryList from "@/components/SubcategoryList";
import Card from "@/components/ui/Card";
import Container from "@/components/ui/Container";
import { getCategories, getSubCategories } from "@/lib/api";
import { cn, focusRing } from "@/lib/cn";
import type { SubCategory } from "@/lib/types";
import PageTransition from "@/components/motion/PageTransition";
import Reveal from "@/components/motion/Reveal";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [categories, subcategories] = await Promise.all([
    getCategories().then((r) => r.data),
    getSubCategories().then((r) => r.data).catch((): SubCategory[] => []),
  ]);

  const subsOf = (categoryId: string) =>
    subcategories
      .filter((s) => s.category === categoryId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ _id, name }) => ({ _id, name }));

  return (
    <PageTransition>
      <Container className="py-8">
        <h1 className="mb-2 text-3xl md:text-4xl">Categories</h1>
        <p className="mb-8 text-text-muted">Pick a category, or jump straight to what you need.</p>

        {/* items-start: expanding one card doesn't stretch its row */}
        <Reveal as="ul" stagger className="grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const href = `/products?category=${category._id}`;
            const subs = subsOf(category._id);
            return (
              <li key={category._id}>
                <Card className="group overflow-hidden">
                  <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-4/3 overflow-hidden bg-sage-light">
                    <Image
                      src={category.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-(--duration-slow) group-hover:scale-105"
                    />
                  </Link>

                  <div className="flex flex-col gap-3 p-5">
                    <h2 className="text-xl">
                      <Link
                        href={href}
                        className={cn("inline-flex items-center gap-2 rounded-sm hover:text-primary", focusRing)}
                      >
                        {category.name}
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 text-primary transition-transform group-hover:translate-x-0.5"
                        />
                      </Link>
                    </h2>

                    {subs.length > 0 && <SubcategoryList subs={subs} categoryName={category.name} />}
                  </div>
                </Card>
              </li>
            );
          })}
        </Reveal>
      </Container>
    </PageTransition>
  );
}
