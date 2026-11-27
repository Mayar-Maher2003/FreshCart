"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/cn";
import ScrollRow from "@/components/ui/ScrollRow";
import { MORPH_NAME } from "@/lib/motion";

/**
 * Main image strip uses native scroll-snap: swipe on touch, thumbnails on
 * desktop. Hover zoom follows the cursor on mouse devices only.
 */
export default function Gallery({
  images,
  title,
  compact = false,
}: {
  images: string[];
  title: string;
  /** Smaller thumbnails and no hover zoom (Quick View). */
  compact?: boolean;
}) {
  const [active, setActive] = useState(0);
  const [origin, setOrigin] = useState("50% 50%");
  const stripRef = useRef<HTMLDivElement>(null);

  // The product page's main image is where a clicked card image morphs to.
  // Set (again) on every mount/show: markMorph clears it when leaving, and
  // a layout effect runs before the view transition captures the new page.
  useLayoutEffect(() => {
    if (!compact && stripRef.current) stripRef.current.style.viewTransitionName = MORPH_NAME;
  }, [compact]);

  const goTo = (index: number) => {
    const strip = stripRef.current;
    if (!strip) return;
    setActive(index);
    strip.scrollTo({ left: index * strip.clientWidth, behavior: "smooth" });
  };

  const onScroll = () => {
    const strip = stripRef.current;
    if (!strip) return;
    const index = Math.round(strip.scrollLeft / strip.clientWidth);
    if (index !== active) setActive(index);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (compact || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${x}% ${y}%`);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Arrows step one image (no edge fade on photos). */}
      <ScrollRow fade={false} label="images">
        <div
          ref={stripRef}
          data-scroll-row
          data-morph
          data-lenis-prevent-horizontal
          onScroll={onScroll}
          role="region"
          aria-label={`${title} images`}
          tabIndex={0}
          className={cn(
            "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain",
            // Product page: the strip is the warm-glass surface. Quick View (compact):
            // the dialog's warm-glass panel is the surface, so no box inside a box.
            compact ? "rounded-lg" : "warm-glass rounded-xl",
            "scrollbar-none",
            focusRing,
          )}
        >
          {images.map((src, i) => (
            <div
              key={src}
              onPointerMove={onPointerMove}
              className="group relative aspect-square w-full shrink-0 snap-center overflow-hidden"
            >
              <Image
                src={src}
                alt={images.length > 1 ? `${title}, image ${i + 1} of ${images.length}` : title}
                fill
                priority={i === 0}
                sizes={compact ? "(min-width: 640px) 400px, 100vw" : "(min-width: 1024px) 50vw, 100vw"}
                style={{ transformOrigin: origin }}
                // Quick View gets the shared product tone; the product page
                // always shows true colors (that's where people decide).
                className={cn(
                  "object-contain mix-blend-multiply",
                  compact
                    ? "product-tone p-4"
                    : "p-6 transition-transform duration-(--duration-slow) pointer-fine:group-hover:scale-150 md:p-10",
                )}
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-text shadow-sm sm:hidden"
          >
            {active + 1} / {images.length}
          </span>
        )}
      </ScrollRow>

      {images.length > 1 && (compact ? <ThumbGrid images={images} active={active} goTo={goTo} /> : (
        <ScrollRow label="image thumbnails">
        <ul data-scroll-row className="flex gap-2 overflow-x-auto p-1 scrollbar-none" aria-label="Choose image" data-lenis-prevent-horizontal>
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-md border-2 warm-glass transition-ui sm:size-20",
                  focusRing,
                  i === active ? "border-primary" : "border-transparent hover:border-sage",
                )}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-contain p-1.5 mix-blend-multiply" />
              </button>
            </li>
          ))}
        </ul>
        </ScrollRow>
      ))}
    </div>
  );
}

const thumbClass = (selected: boolean) =>
  cn(
    // Quick View thumbs sit on the panel's warm glass directly; only the border marks them.
    "relative block aspect-square w-full overflow-hidden rounded-md border-2 transition-ui",
    focusRing,
    selected ? "border-primary" : "border-glass-border hover:border-sage",
  );

/**
 * Compact thumbnails: a 4-column grid as wide as the main image, never
 * scrolling. With more than 4 images: 3 thumbnails + a "+N" tile that steps
 * to the next image.
 */
function ThumbGrid({ images, active, goTo }: { images: string[]; active: number; goTo: (i: number) => void }) {
  const overflow = images.length > 4;
  const shown = overflow ? images.slice(0, 3) : images;
  const extra = images.length - 3;
  const next = (active + 1) % images.length;

  return (
    <ul className="grid grid-cols-4 gap-2" aria-label="Choose image">
      {shown.map((src, i) => (
        <li key={src}>
          <button
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Show image ${i + 1}`}
            aria-current={i === active ? "true" : undefined}
            className={thumbClass(i === active)}
          >
            <Image src={src} alt="" fill sizes="96px" className="product-tone object-contain p-1.5 mix-blend-multiply" />
          </button>
        </li>
      ))}
      {overflow && (
        <li>
          <button
            type="button"
            onClick={() => goTo(Math.max(3, next))}
            aria-label={`Show next image (${extra} more)`}
            className={thumbClass(active >= 3)}
          >
            <Image src={images[3]} alt="" fill sizes="96px" className="product-tone object-contain p-1.5 opacity-40 mix-blend-multiply" />
            <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-ink">
              +{extra}
            </span>
          </button>
        </li>
      )}
    </ul>
  );
}
