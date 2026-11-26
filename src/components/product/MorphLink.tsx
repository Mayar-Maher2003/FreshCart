"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { isPlainClick, markMorph } from "@/lib/motion";

/**
 * Link to a product page whose image morphs into the page's gallery.
 * On a plain click, the first `[data-morph]` inside the nearest
 * `[data-morph-scope]` (a product card) or <dialog> (Quick View) gets the
 * shared view-transition name.
 */
export default function MorphLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || !isPlainClick(e)) return;
        const scope = e.currentTarget.closest("[data-morph-scope], dialog");
        markMorph(scope?.querySelector("[data-morph]"));
      }}
    />
  );
}
