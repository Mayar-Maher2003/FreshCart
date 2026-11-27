import CategoryMarquee from "@/components/CategoryMarquee";
import Reveal from "@/components/motion/Reveal";
import Skeleton from "@/components/ui/Skeleton";
import type { Category } from "@/lib/types";

/** Round category images in a slow, endless row (CategoryMarquee). */
export default function CategoryRow({ categories }: { categories: Category[] }) {
  return (
    <Reveal>
      <CategoryMarquee categories={categories} />
    </Reveal>
  );
}

export function CategoryRowSkeleton() {
  return (
    <div className="-mx-4 flex gap-4 overflow-hidden px-4 py-2 sm:mx-0 sm:px-0 md:gap-6" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="flex w-24 shrink-0 flex-col items-center gap-2 md:w-28">
          <Skeleton className="size-20 rounded-full md:size-22" />
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </div>
  );
}
