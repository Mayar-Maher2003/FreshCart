"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  endArrival,
  getLenis,
  gsap,
  isPlainClick,
  prefersReducedMotion,
  ScrollTrigger,
  setLenis,
  startArrival,
} from "@/lib/motion";

/** Soft, decelerating curve for anchor jumps (expo out). */
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Lenis smooth scrolling (mouse wheel and trackpad; touch stays native),
 * driven by GSAP's ticker so ScrollTrigger stays in sync. Also:
 * - same-page #anchor links scroll smoothly, below the sticky header
 * - scroll to top on route change (browser back/forward keeps its position)
 * - flags client navigations as "arrivals" (see lib/motion)
 * With prefers-reduced-motion, scrolling stays native.
 */
export default function SmoothScroll() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);
  const isPopState = useRef(false);

  useEffect(() => {
    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;

    if (!prefersReducedMotion()) {
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, stopInertiaOnNavigate: true });
      setLenis(lenis);
      lenis.on("scroll", ScrollTrigger.update);
      const instance = lenis;
      tick = (time) => instance.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    // Anchor offset = sticky header height (+ breathing room). Read by scroll-margin-top.
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    const headerObserver = new ResizeObserver(() => {
      if (header) document.documentElement.style.setProperty("--anchor-offset", `${header.offsetHeight + 16}px`);
    });
    if (header) headerObserver.observe(header);

    // Streamed sections change the page height: re-measure trigger positions.
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const bodyObserver = new ResizeObserver(() => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    bodyObserver.observe(document.body);

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || !isPlainClick(e)) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;

      const samePage = url.pathname === location.pathname && url.search === location.search;
      if (samePage && url.hash) {
        const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (!target) return;
        e.preventDefault();
        history.replaceState(history.state, "", url.hash);
        // Measure where the target rests, ignoring a reveal still waiting to fade up.
        const style = getComputedStyle(target);
        const shift = style.transform === "none" ? 0 : new DOMMatrixReadOnly(style.transform).m42;
        const top =
          target.getBoundingClientRect().top + window.scrollY - shift - (parseFloat(style.scrollMarginTop) || 0);
        const smooth = getLenis();
        if (smooth) smooth.scrollTo(top, { duration: 1.1, easing: easeOutExpo });
        else window.scrollTo({ top });
        // Move keyboard focus along, like a native anchor jump.
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
        return;
      }
      if (url.pathname !== location.pathname) startArrival();
    };

    const onPopState = () => {
      isPopState.current = true;
      startArrival();
    };

    // Scrolling ends the arrival window: from then on, reveals play normally.
    const onInput = () => endArrival();

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchmove", onInput, { passive: true });
    window.addEventListener("keydown", onInput);

    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchmove", onInput);
      window.removeEventListener("keydown", onInput);
      headerObserver.disconnect();
      bodyObserver.disconnect();
      clearTimeout(refreshTimer);
      if (tick) gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  // Layout effect: runs in the navigation commit, before the view transition
  // captures the new page, so nothing jumps mid-crossfade.
  useLayoutEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const lenis = getLenis();
    if (!isPopState.current) {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      lenis?.resize();
    }
    isPopState.current = false;
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
