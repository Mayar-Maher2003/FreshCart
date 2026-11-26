import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import Skeleton from "@/components/ui/Skeleton";
import { cn, focusRing } from "@/lib/cn";
import type { Category } from "@/lib/types";

const row = "-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-10 lg:overflow-visible";

/** Round category images that scroll sideways on small screens. */
export default function CategoryRow({ categories }: { categories: Category[] }) {
  return (
    <Reveal as="ul" stagger className={row} data-lenis-prevent-horizontal>
      {categories.map((c) => (
        <li key={c._id} className="w-24 shrink-0 snap-start lg:w-auto">
          <Link
            href={`/products?category=${c._id}`}
            className={cn("group flex flex-col items-center gap-2 rounded-md p-1 text-center", focusRing)}
          >
            <span className="relative size-20 overflow-hidden rounded-full border border-border bg-sage-light shadow-sm transition-[box-shadow,translate] duration-(--duration-slow) ease-out group-hover:shadow-md motion-safe:group-hover:-translate-y-0.5 md:size-22">
              <Image
                src={c.image}
                alt=""
                fill
                sizes="88px"
                className="object-cover transition-transform duration-(--duration-slow) group-hover:scale-105"
              />
            </span>
            <span className="text-sm font-medium leading-tight text-text group-hover:text-primary">{c.name}</span>
          </Link>
        </li>
      ))}
    </Reveal>
  );
}

export function CategoryRowSkeleton() {
  return (
    <div className={row} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="flex w-24 shrink-0 flex-col items-center gap-2 lg:w-auto">
          <Skeleton className="size-20 rounded-full md:size-22" />
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </div>
  );
}
