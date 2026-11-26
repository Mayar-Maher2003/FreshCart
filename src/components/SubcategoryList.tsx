"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { cn, focusRing } from "@/lib/cn";

const VISIBLE = 4;

type Sub = { _id: string; name: string };

function Links({ subs }: { subs: Sub[] }) {
  return (
    <>
      {subs.map((sub) => (
        <li key={sub._id}>
          <Link
            href={`/products?subcategory=${sub._id}`}
            className={cn("block rounded-sm py-1 text-sm text-text-muted transition-colors hover:text-primary", focusRing)}
          >
            {sub.name}
          </Link>
        </li>
      ))}
    </>
  );
}

/** First 4 subcategories, the rest expand with a smooth height animation. */
export default function SubcategoryList({ subs, categoryName }: { subs: Sub[]; categoryName: string }) {
  const [expanded, setExpanded] = useState(false);
  const moreId = useId();
  const first = subs.slice(0, VISIBLE);
  const rest = subs.slice(VISIBLE);
  const list = "grid grid-cols-2 gap-x-4";

  return (
    <div className="flex flex-col gap-1">
      <ul className={list} aria-label={`${categoryName} subcategories`}>
        <Links subs={first} />
      </ul>

      {rest.length > 0 && (
        <>
          {/* grid-rows 0fr -> 1fr animates to the content's natural height */}
          <div
            id={moreId}
            inert={!expanded}
            className={cn(
              "grid transition-[grid-template-rows] duration-(--duration-slow)",
              expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            )}
          >
            <ul className={cn(list, "overflow-hidden")} aria-label={`More ${categoryName} subcategories`}>
              <Links subs={rest} />
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls={moreId}
            className={cn("mt-1 w-fit rounded-sm py-1 text-sm font-medium text-primary hover:text-primary-hover", focusRing)}
          >
            {expanded ? "Show less" : `View all (${subs.length})`}
          </button>
        </>
      )}
    </div>
  );
}
