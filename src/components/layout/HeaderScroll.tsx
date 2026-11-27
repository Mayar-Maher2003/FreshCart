"use client";

import { useEffect } from "react";

/** Past this, the home header turns solid (globals.css, "Header over the hero"). */
const SOLID_AFTER = 80;
/** Past this, the hero's "Scroll" cue fades out. */
const CUE_AFTER = 8;

/**
 * Marks how far the page is scrolled on <html>:
 * `header-scrolled` (> 80px) and `page-scrolled` (> 8px). Works with Lenis,
 * which scrolls the window itself.
 */
export default function HeaderScroll() {
  useEffect(() => {
    const html = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      html.classList.toggle("header-scrolled", y > SOLID_AFTER);
      html.classList.toggle("page-scrolled", y > CUE_AFTER);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
