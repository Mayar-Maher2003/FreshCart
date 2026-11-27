import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type Lenis from "lenis";
import { useSyncExternalStore } from "react";

/**
 * Shared motion setup: GSAP + ScrollTrigger, the Lenis instance, and the
 * "Forest Luxury" motion settings. Client components only.
 */

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };

/** Calm, soft, once. Distances are in px. */
export const MOTION = {
  duration: 0.7,
  ease: "power2.out",
  stagger: 0.07,
  distance: 20,
  distanceMobile: 12,
} as const;

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const DESKTOP = "(min-width: 768px)";

export function prefersReducedMotion() {
  return typeof window === "undefined" || window.matchMedia(REDUCED_MOTION).matches;
}

const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/**
 * Live reduced-motion preference. The server (and hydration) assume reduced
 * motion, so the static version renders first and motion starts after.
 */
export function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => true);
}

export function revealDistance() {
  return window.matchMedia(DESKTOP).matches ? MOTION.distance : MOTION.distanceMobile;
}

/* --------------------------------- Lenis --------------------------------- */

let lenis: Lenis | null = null;

export const getLenis = () => lenis;
export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};

/* ------------------------------- Arrival -------------------------------- */

/**
 * After a client-side navigation, the page crossfade (View Transitions) is
 * the arrival animation. Reveals that are already on screen then show at
 * once instead of animating a second time. Ends on the first scroll input,
 * or after a few seconds (slow pages still get their reveal).
 */
let arrivalUntil = 0;

export function startArrival() {
  arrivalUntil = performance.now() + 4000;
}

export function endArrival() {
  arrivalUntil = 0;
}

export function isArrival() {
  return (
    performance.now() < arrivalUntil &&
    typeof document !== "undefined" &&
    "startViewTransition" in document
  );
}

/* --------------------------- Shared-element morph --------------------------- */

/** The one view-transition-name shared by a product image and the product page gallery. */
export const MORPH_NAME = "product-hero";

/**
 * Gives `el` the shared name right before navigating to its product page, so
 * the browser morphs it into the gallery. Other candidates (`[data-morph]`)
 * drop the name first: two visible elements with one name cancel the
 * whole transition.
 */
export function markMorph(el: Element | null | undefined) {
  if (!(el instanceof HTMLElement) || prefersReducedMotion()) return;
  document.querySelectorAll<HTMLElement>("[data-morph]").forEach((node) => {
    node.style.viewTransitionName = "none";
  });
  el.style.viewTransitionName = MORPH_NAME;
}

/** True for a plain left click that the browser would follow in this tab. */
export function isPlainClick(e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}
