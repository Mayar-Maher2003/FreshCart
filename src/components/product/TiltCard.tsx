"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { prefersReducedMotion } from "@/lib/motion";

const MAX_TILT = 4; // degrees
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/**
 * Product card shell that "pops out" on hover (desktop): lift, slight
 * scale, a larger softer shadow and a small tilt that follows the cursor.
 * The tilt is written as CSS variables at most once per frame; the look
 * and timing live in globals.css (".tilt-card"), which also turns it off
 * for touch and reduced motion.
 */
export default function TiltCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia(FINE_POINTER);
    let frame = 0;
    let rect: DOMRect | null = null;
    let x = 0;
    let y = 0;

    const apply = () => {
      frame = 0;
      el.style.setProperty("--tilt-x", `${(-y * MAX_TILT * 2).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${(x * MAX_TILT * 2).toFixed(2)}deg`);
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      rect = null;
      el.style.removeProperty("--tilt-x");
      el.style.removeProperty("--tilt-y");
    };
    // Measured on enter, before the hover transform changes the box.
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") rect = el.getBoundingClientRect();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches || prefersReducedMotion()) return;
      rect ??= el.getBoundingClientRect();
      // -0.5 … 0.5 across the card.
      x = Math.min(0.5, Math.max(-0.5, (e.clientX - rect.left) / rect.width - 0.5));
      y = Math.min(0.5, Math.max(-0.5, (e.clientY - rect.top) / rect.height - 0.5));
      frame ||= requestAnimationFrame(apply);
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", reset);
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", reset);
      reset();
    };
  }, []);

  return <div ref={ref} data-tilt-card className={cn("tilt-card", className)} {...props} />;
}
