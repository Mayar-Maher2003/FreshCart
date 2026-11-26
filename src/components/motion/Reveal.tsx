"use client";

import { useRef, type HTMLAttributes, type ReactNode } from "react";
import {
  gsap,
  isArrival,
  MOTION,
  prefersReducedMotion,
  revealDistance,
  ScrollTrigger,
  useGSAP,
} from "@/lib/motion";

type RevealProps = HTMLAttributes<HTMLElement> & {
  as?: "div" | "ul" | "section";
  /** Animate the direct children one after another instead of the element itself. */
  stagger?: boolean;
  /** Play on mount (above-the-fold content) instead of when scrolled into view. */
  immediate?: boolean;
  /** Seconds. */
  delay?: number;
  children: ReactNode;
};

/**
 * Soft fade-up, once. The one way content animates in, site-wide.
 *
 * Content is never left invisible: CSS hides `[data-reveal]` only when
 * `html.motion` is set (JS on, no reduced motion), and a CSS failsafe fades
 * it in after ~2.5s if this component never takes over (globals.css).
 * Children marked `data-reveal-skip` are left alone (e.g. fixed bars).
 *
 * State lives on the DOM node (`data-reveal="done"`, `data-revealed` per
 * child), so routes kept alive by Cache Components don't replay on return.
 */
export default function Reveal({
  as: Tag = "div",
  stagger = false,
  immediate = false,
  delay = 0,
  children,
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const el = ref.current;
      if (!el || el.dataset.reveal === "done") return;

      const done = () => {
        el.dataset.reveal = "done";
      };

      const targets = stagger
        ? Array.from(el.children).filter(
            (child): child is HTMLElement =>
              child instanceof HTMLElement && !child.hasAttribute("data-reveal-skip") && !child.hasAttribute("data-revealed"),
          )
        : [el];
      if (targets.length === 0) return done();

      // Show at once when: reduced motion; the CSS failsafe already started
      // (slow JS); or the page just arrived via a crossfade and this is on screen.
      const failsafeStarted = Number(getComputedStyle(targets[0]).opacity) > 0.01;
      const onScreen = el.getBoundingClientRect().top < window.innerHeight;
      if (prefersReducedMotion() || failsafeStarted || (isArrival() && onScreen)) return done();

      gsap.set(targets, { opacity: 0, y: revealDistance() });
      el.dataset.reveal = "ready"; // JS owns the hidden state now; the CSS rule steps aside.

      const play = contextSafe!((batch: HTMLElement[], extraDelay = 0) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: MOTION.duration,
          ease: MOTION.ease,
          stagger: MOTION.stagger,
          delay: extraDelay,
          clearProps: "opacity,transform",
          onComplete: () => {
            batch.forEach((node) => node.setAttribute("data-revealed", ""));
            if (!stagger || targets.every((t) => t.hasAttribute("data-revealed"))) done();
          },
        }),
      );

      if (immediate) {
        play(targets, delay);
      } else if (stagger) {
        // Batches items that enter together (a row), so long grids don't queue up.
        ScrollTrigger.batch(targets, {
          start: "top 92%",
          once: true,
          onEnter: (batch) => play(batch as HTMLElement[], delay),
        });
      } else {
        ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => play(targets, delay) });
      }
    },
    { scope: ref },
  );

  return (
    // The ref type is the shared HTMLElement base of div/ul/section.
    <Tag ref={ref as never} data-reveal={stagger ? "group" : "item"} {...props}>
      {children}
    </Tag>
  );
}
