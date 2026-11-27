// "Fly to cart": a few small brand-green dots shoot out of the cart icon in
// the clicked button and arc to the header cart icon, one after another.
// Each landing kicks the icon; the last one bounces it and updates the counter.
// Client only.

import { useSyncExternalStore } from "react";
import { gsap, prefersReducedMotion } from "./motion";

const DOTS = [
  { size: 8, color: "var(--primary)" },
  { size: 6, color: "var(--primary-hover)" },
  { size: 9, color: "var(--primary)" },
  { size: 7, color: "var(--primary-hover)" },
  { size: 5, color: "var(--primary)" },
];
const GAP = 0.09; // seconds between dots
const DURATION = 0.7; // seconds per dot

/** Header icon, dots 1 to n-1: a small kick (squash, then back). Seconds. */
const KICK = { squash: 0.05, settle: 0.11 };
/** Header icon, last dot: one clear, soft bounce (squash, jump, settle). Seconds. */
const BOUNCE = { squash: 0.08, jump: 0.14, settle: 0.24 };

const sum = (steps: Record<string, number>) => Object.values(steps).reduce((a, b) => a + b, 0);
/** From the click to the last dot landing. */
const FLIGHT_S = (DOTS.length - 1) * GAP + DURATION;
const BOUNCE_S = sum(BOUNCE);
/** Everything ends for sure (counter + pop-up), even if a tween is interrupted. */
const SAFETY_MS = (FLIGHT_S + BOUNCE_S) * 1000 + 400;

/* ------------------- Flights in progress (holds the badge) ------------------- */

let flights = 0;
const listeners = new Set<() => void>();
const setFlights = (n: number) => {
  flights = Math.max(0, n);
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** True while dots are on their way; the cart counter waits for the last one. */
export function useCartFlying() {
  return useSyncExternalStore(subscribe, () => flights > 0, () => false);
}

/* --------------------------------- Helpers --------------------------------- */

function isVisible(el: Element) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
}

/** The visible header cart icon (desktop and mobile share one header). */
function findTarget() {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]")).find(isVisible) ?? null;
}

const center = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/** Shows `el` above everything, including an open modal dialog (top layer). */
function showOnTop(el: HTMLElement) {
  if (typeof el.showPopover !== "function") return;
  el.popover = "manual";
  try {
    el.showPopover();
  } catch {
    // Already shown or unsupported: the fixed position + z-index still apply.
  }
}

/** Tiny "tap" on the icon inside the pressed button. */
function tap(icon: Element) {
  gsap.fromTo(icon, { scale: 0.78 }, { scale: 1, duration: 0.3, ease: "back.out(3)", overwrite: true, clearProps: "transform" });
}

const cartIcon = (target: HTMLElement) => target.querySelector("svg") ?? target;

/** Dots 1 to n-1: a small kick on the header cart icon. Restarts on every landing. */
function kick(target: HTMLElement) {
  const icon = cartIcon(target);
  gsap.killTweensOf(icon);
  gsap
    .timeline()
    .to(icon, { scaleX: 1.07, scaleY: 0.93, y: 0.5, duration: KICK.squash, ease: "power1.out" })
    .to(icon, { scaleX: 1, scaleY: 1, y: 0, duration: KICK.settle, ease: "power2.out", clearProps: "transform" });
}

/** Last dot: a clear, soft squash and jump, then it settles (BOUNCE_S in total). */
function bounce(target: HTMLElement) {
  const icon = cartIcon(target);
  gsap.killTweensOf(icon);
  gsap
    .timeline()
    .to(icon, { scaleX: 1.16, scaleY: 0.84, y: 1, duration: BOUNCE.squash, ease: "power1.out" })
    .to(icon, { scaleX: 0.94, scaleY: 1.08, y: -4, duration: BOUNCE.jump, ease: "power2.out" })
    .to(icon, { scaleX: 1, scaleY: 1, y: 0, duration: BOUNCE.settle, ease: "power2.inOut", clearProps: "transform" });
}

/** Point on a quadratic curve from a to b through control point c. */
const curve = (a: number, c: number, b: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

/* --------------------------------- Flight --------------------------------- */

/**
 * Sends the dots from the cart icon inside `from` (the pressed button; its
 * center when it has no icon) to the header cart. Dots 1 to n-1 give the
 * icon a small kick; the last one updates the counter and gives one clear
 * bounce. Resolves once that bounce has settled (for the pop-up), at once
 * when there's nothing to animate (reduced motion, no visible cart icon).
 */
export function flyToCart(from: HTMLElement): Promise<void> {
  const target = findTarget();
  if (prefersReducedMotion() || !target) return Promise.resolve();

  const icon = from.querySelector("svg");
  if (icon) tap(icon);
  const start = center(icon ?? from);
  const end = center(target);

  // A layer above the page (and above an open Quick View) that holds the dots.
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:fixed;inset:0;width:auto;height:auto;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;z-index:90";
  document.body.appendChild(layer);
  showOnTop(layer);

  setFlights(flights + 1);

  return new Promise((resolve) => {
    const tweens: gsap.core.Tween[] = [];
    let landed = false;
    let done = false;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    // Last dot in: the counter updates (useCartFlying turns false).
    const land = () => {
      if (landed) return;
      landed = true;
      tweens.forEach((t) => t.kill());
      layer.remove();
      setFlights(flights - 1);
    };
    // The final bounce has settled: the pop-up may show. A timer, not the
    // tween's onComplete, so a newer flight restarting the icon can't hold it up.
    const complete = () => {
      if (done) return;
      done = true;
      clearTimeout(safety);
      clearTimeout(settleTimer);
      resolve();
    };
    const safety = setTimeout(() => {
      land();
      complete();
    }, SAFETY_MS);

    // The arc lifts above the higher of the two points, more for longer trips.
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const lift = Math.min(160, 40 + distance * 0.25);

    DOTS.forEach((d, i) => {
      const dot = document.createElement("span");
      dot.style.cssText = [
        "position:fixed",
        "left:0",
        "top:0",
        `width:${d.size}px`,
        `height:${d.size}px`,
        `margin:${-d.size / 2}px 0 0 ${-d.size / 2}px`,
        "border-radius:9999px",
        `background:${d.color}`,
        "opacity:0",
        "will-change:transform,opacity",
      ].join(";");
      layer.appendChild(dot);

      // Each dot takes a slightly different path, so they read as a little stream.
      const cx = (start.x + end.x) / 2 + (i - (DOTS.length - 1) / 2) * 10;
      const cy = Math.min(start.y, end.y) - lift - i * 6;
      const p = { t: 0 };
      const last = i === DOTS.length - 1;

      tweens.push(
        gsap.to(p, {
          t: 1,
          duration: DURATION,
          delay: i * GAP,
          ease: "power1.inOut",
          onStart: () => {
            dot.style.opacity = "1";
          },
          onUpdate: () => {
            const x = curve(start.x, cx, end.x, p.t);
            const y = curve(start.y, cy, end.y, p.t);
            const scale = 1 - 0.3 * p.t;
            // Fades only right at the end.
            dot.style.opacity = String(p.t < 0.85 ? 1 : (1 - p.t) / 0.15);
            dot.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
          },
          onComplete: () => {
            dot.remove();
            if (!last) return kick(target);
            land();
            bounce(target);
            settleTimer = setTimeout(complete, BOUNCE_S * 1000);
          },
        }),
      );
    });
  });
}
