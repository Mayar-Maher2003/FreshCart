import type { Product } from "@/lib/types";
import ProductCard, { ProductCardSkeleton } from "./ProductCard";

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4";

export default function ProductGrid({ products, priority = false }: { products: Product[]; priority?: boolean }) {
  return (
    <ul className={grid}>
      {products.map((product, i) => (
        <li key={product._id}>
          <ProductCard product={product} priority={priority && i < 4} />
        </li>
      ))}
    </ul>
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
