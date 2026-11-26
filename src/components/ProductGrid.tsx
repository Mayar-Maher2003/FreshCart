import Reveal from "@/components/motion/Reveal";
import type { Product } from "@/lib/types";
import ProductCard, { ProductCardSkeleton } from "./ProductCard";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4";

export default function ProductGrid({
  products,
  priority = false,
  reveal = true,
}: {
  products: Product[];
  priority?: boolean;
  /** Staggered fade-up on scroll. Off on /products, where results swap on every filter change. */
  reveal?: boolean;
}) {
  const items = products.map((product, i) => (
    <li key={product._id}>
      <ProductCard product={product} priority={priority && i < 4} />
    </li>
  ));

  return reveal ? (
    <Reveal as="ul" stagger className={grid}>
      {items}
    </Reveal>
  ) : (
    <ul className={grid}>{items}</ul>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={grid} role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
