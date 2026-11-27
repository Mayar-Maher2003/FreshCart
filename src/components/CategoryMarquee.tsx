"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { getCategoryImage } from "@/lib/categoryImages";
import { cn, focusRing } from "@/lib/cn";
import { gsap, useReducedMotion } from "@/lib/motion";
import ScrollRow, { ScrollArrow } from "@/components/ui/ScrollRow";
import type { Category } from "@/lib/types";

const SPEED = 30; // px per second, right → left
const DRAG_THRESHOLD = 6; // px before a press becomes a drag (and the click is cancelled)
const TOUCH_RESUME_MS = 1500;
const COPIES = 3; // one real list + two copies, always wider than the screen
const EDGE = 56; // px kept clear of the faded edges when an item gets focus
const STEP = 0.85; // share of the visible width one arrow click moves

const list = "flex shrink-0 gap-4 md:gap-6";

function Items({ categories }: { categories: Category[] }) {
  return categories.map((c) => {
    const image = getCategoryImage(c);
    return (
      <li key={c._id} className="w-24 shrink-0 md:w-28">
        <Link
          href={`/products?category=${c._id}`}
          draggable={false}
          className={cn("group flex flex-col items-center gap-2 rounded-md p-1 text-center", focusRing)}
        >
          <span className="relative size-20 overflow-hidden rounded-full border border-glass-border warm-glass shadow-sm transition-[box-shadow,translate] duration-(--duration-slow) ease-out group-hover:shadow-md motion-safe:group-hover:-translate-y-0.5 md:size-22">
            <Image
              src={image.src}
              alt=""
              fill
              sizes="88px"
              draggable={false}
              style={{ objectPosition: image.focus }}
              className="object-cover transition-transform duration-(--duration-slow) group-hover:scale-105"
            />
          </span>
          <span className="text-sm font-medium leading-tight text-text group-hover:text-primary">{c.name}</span>
        </Link>
      </li>
    );
  });
}

/**
 * "Shop by category" as a slow, seamless marquee. Pauses on hover, touch
 * and keyboard focus; can be dragged or swiped and carries on from there.
 * The copies are hidden from screen readers and the tab order.
 * Reduced motion (and the server render): a still row that scrolls sideways.
 */
export default function CategoryMarquee({ categories }: { categories: Category[] }) {
  const reduced = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLUListElement>(null);
  // Set by the effect: moves the loop by about one visible width (arrow buttons).
  const nudgeRef = useRef<(dir: -1 | 1) => void>(() => {});

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const first = firstRef.current;
    if (reduced || !viewport || !track || !first) return;

    const pos = { x: 0 };
    let setWidth = 0; // one list + its trailing gap
    let hovered = false;
    let focused = false;
    let touchHold = false;
    let visible = true;
    let dragging = false;
    let moved = false;
    let pointerId: number | null = null;
    let startX = 0;
    let startPos = 0;
    let resumeTimer: ReturnType<typeof setTimeout> | undefined;
    let tween: gsap.core.Tween | null = null;

    const measure = () => {
      setWidth = first.offsetWidth + parseFloat(getComputedStyle(track).columnGap || "0");
    };
    // Keeps x in (-setWidth, 0]: the copies make that range look endless.
    const wrap = (x: number) => (setWidth > 0 ? ((x % setWidth) - setWidth) % setWidth : x);
    const render = () => {
      track.style.transform = `translate3d(${pos.x}px,0,0)`;
    };

    const tick = (_time: number, deltaMs: number) => {
      if (!visible || hovered || focused || touchHold || dragging || tween) return;
      pos.x = wrap(pos.x - (SPEED * Math.min(deltaMs, 50)) / 1000);
      render();
    };

    const holdTouch = () => {
      touchHold = true;
      clearTimeout(resumeTimer);
    };
    const releaseTouch = () => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => (touchHold = false), TOUCH_RESUME_MS);
    };

    const onPointerEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hovered = true;
    };
    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") hovered = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startPos = pos.x;
      moved = false;
      tween?.kill();
      tween = null;
      if (e.pointerType !== "mouse") holdTouch();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      if (!dragging && Math.abs(dx) > DRAG_THRESHOLD) {
        dragging = true;
        moved = true;
        viewport.setPointerCapture(e.pointerId);
      }
      if (!dragging) return;
      pos.x = wrap(startPos + dx);
      render();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      dragging = false;
      if (e.pointerType !== "mouse") releaseTouch();
    };
    // A drag never opens a category.
    const onClickCapture = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    };
    // Sideways trackpad scrolling moves it too.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      pos.x = wrap(pos.x - e.deltaX);
      render();
    };

    // Keyboard: pause, and bring the focused item fully into view.
    const onFocusIn = (e: FocusEvent) => {
      focused = true;
      const item = (e.target as HTMLElement).closest("li");
      if (!item) return;
      const view = viewport.getBoundingClientRect();
      const box = item.getBoundingClientRect();
      let x: number | null = null;
      if (box.left < view.left + EDGE) x = EDGE - item.offsetLeft;
      else if (box.right > view.right - EDGE) x = view.width - EDGE - item.offsetLeft - item.offsetWidth;
      if (x === null) return;
      // The focused item is in the first (real) list, so stay inside it.
      x = Math.min(0, Math.max(x, -setWidth + 1));
      tween?.kill();
      tween = gsap.to(pos, {
        x,
        duration: 0.4,
        ease: "power2.out",
        onUpdate: render,
        onComplete: () => (tween = null),
      });
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!viewport.contains(e.relatedTarget as Node | null)) focused = false;
    };

    // Arrows: pause, glide one visible width (wrapping like the loop), then
    // carry on after the same short pause as after a touch.
    nudgeRef.current = (dir) => {
      tween?.kill();
      holdTouch();
      const proxy = { x: pos.x };
      tween = gsap.to(proxy, {
        x: pos.x - dir * viewport.clientWidth * STEP,
        duration: 0.6,
        ease: "power2.inOut",
        onUpdate: () => {
          pos.x = wrap(proxy.x);
          render();
        },
        onComplete: () => {
          tween = null;
          releaseTouch();
        },
      });
    };

    measure();
    const resize = new ResizeObserver(() => {
      measure();
      pos.x = wrap(pos.x);
      render();
    });
    resize.observe(first);
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(viewport);

    viewport.addEventListener("pointerenter", onPointerEnter);
    viewport.addEventListener("pointerleave", onPointerLeave);
    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", onPointerUp);
    viewport.addEventListener("pointercancel", onPointerUp);
    viewport.addEventListener("click", onClickCapture, true);
    viewport.addEventListener("wheel", onWheel, { passive: true });
    viewport.addEventListener("focusin", onFocusIn);
    viewport.addEventListener("focusout", onFocusOut);
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      tween?.kill();
      clearTimeout(resumeTimer);
      resize.disconnect();
      io.disconnect();
      viewport.removeEventListener("pointerenter", onPointerEnter);
      viewport.removeEventListener("pointerleave", onPointerLeave);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", onPointerUp);
      viewport.removeEventListener("pointercancel", onPointerUp);
      viewport.removeEventListener("click", onClickCapture, true);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("focusin", onFocusIn);
      viewport.removeEventListener("focusout", onFocusOut);
      track.style.transform = "";
      nudgeRef.current = () => {};
    };
  }, [reduced]);

  if (reduced) {
    return (
      <ScrollRow className="-mx-4 sm:mx-0" label="categories">
        <ul data-scroll-row className={cn(list, "snap-x scroll-px-4 overflow-x-auto px-4 py-2 scrollbar-none sm:scroll-px-0 sm:px-0 [&>li]:snap-start")} data-lenis-prevent-horizontal>
          <Items categories={categories} />
        </ul>
      </ScrollRow>
    );
  }

  return (
    // The arrows sit outside the draggable viewport, so a click is never a drag.
    <div className="relative -mx-4 sm:mx-0">
    <div
      ref={viewportRef}
      id="category-marquee"
      data-lenis-prevent-horizontal
      // overflow clip (not hidden): focus can't scroll it natively, so only the transform moves it.
      className="touch-pan-y select-none overflow-x-clip py-2 [mask-image:linear-gradient(to_right,transparent,var(--text)_3rem,var(--text)_calc(100%-3rem),transparent)]"
    >
      <div ref={trackRef} className="flex w-max gap-4 will-change-transform md:gap-6">
        {Array.from({ length: COPIES }, (_, i) => (
          <ul
            key={i}
            ref={i === 0 ? firstRef : undefined}
            aria-hidden={i > 0 || undefined}
            inert={i > 0}
            className={list}
          >
            <Items categories={categories} />
          </ul>
        ))}
      </div>
    </div>
    {/* The loop has no ends, so both arrows always show. */}
    <ScrollArrow dir={-1} controls="category-marquee" label="categories" onClick={() => nudgeRef.current(-1)} />
    <ScrollArrow dir={1} controls="category-marquee" label="categories" onClick={() => nudgeRef.current(1)} />
    </div>
  );
}
