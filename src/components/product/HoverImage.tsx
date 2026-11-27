"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The product's second image, crossfaded in while the card is hovered
 * (desktop). It loads only on the first hover, and shows only once loaded.
 * Off for touch and reduced motion.
 */
export default function HoverImage({ src, sizes, className }: { src?: string; sizes: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [load, setLoad] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const card = ref.current?.closest<HTMLElement>("[data-tilt-card]");
    if (!src || !card || load) return;
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !prefersReducedMotion()) setLoad(true);
    };
    card.addEventListener("pointerenter", onEnter);
    return () => card.removeEventListener("pointerenter", onEnter);
  }, [src, load]);

  if (!src) return null;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        // Own background, so it fully covers the cover image as it fades in.
        "absolute inset-0 bg-sage-light opacity-0 transition-opacity duration-(--duration-slow) ease-out motion-reduce:hidden",
        loaded && "pointer-fine:group-hover:opacity-100",
      )}
    >
      {load && <Image src={src} alt="" fill sizes={sizes} onLoad={() => setLoaded(true)} className={className} />}
    </span>
  );
}
