"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { cn, focusRing } from "@/lib/cn";
import { SHOW_DISCOUNTS } from "@/lib/config";
import { DESKTOP, gsap, MOTION, prefersReducedMotion, REDUCED_MOTION, useGSAP } from "@/lib/motion";

const SLIDE_S = 6; // seconds each slide stays
const FADE_S = 1.2; // crossfade
const ZOOM_TO = 1.08; // Ken Burns, over the slide's time
const SWIPE_PX = 50;

type Slide = {
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  key: keyof HeroLinks;
  image: string;
  /** Focus point (object-position) so the subject stays in view when narrow screens crop the sides. */
  focus?: string;
};

export type HeroLinks = { fashion: string; electronics: string; beauty: string; offers: string; all: string };

const slides: Slide[] = [
  {
    tag: "New Season",
    title: "Fresh styles for every day",
    subtitle: "Discover the latest fashion picks at prices you'll love.",
    cta: "Shop fashion",
    key: "fashion",
    image: "/assets/clothes.avif",
    focus: "52% 38%", // the couple: faces stay in the wide desktop crop
  },
  {
    tag: "Electronics",
    title: "Tech that keeps up with you",
    subtitle: "Headphones, smartwatches and more, all in one place.",
    cta: "Shop electronics",
    key: "electronics",
    image: "/assets/electronics.avif",
    focus: "62% 42%", // the woman with headphones
  },
  {
    tag: "Beauty & Health",
    title: "Your glow starts here",
    subtitle: "Gentle, effective skincare for your daily routine.",
    cta: "Shop skincare",
    key: "beauty",
    image: "/assets/beauty-health.avif",
    focus: "42% 55%", // the dropper bottle
  },
  // The sale message only while sale prices are shown (lib/config).
  SHOW_DISCOUNTS
    ? {
        tag: "Limited Offer",
        title: "Up to 40% off",
        subtitle: "Big savings across all categories. This week only.",
        cta: "See offers",
        key: "offers",
        image: "/assets/offer.avif",
        focus: "55% 50%", // the parcel hand-over
      }
    : {
        tag: "Free Delivery",
        title: "Delivered to your door, free",
        subtitle: "Free delivery on every order. Pay by card or cash on delivery.",
        cta: "Start shopping",
        key: "all",
        image: "/assets/offer.avif",
        focus: "55% 50%", // the parcel hand-over
      },
];

const pad = (n: number) => String(n).padStart(2, "0");

const glassButton = cn(
  "flex size-10 items-center justify-center rounded-full text-ivory ring-1 ring-ivory/30 transition-ui hover:bg-ivory/15",
  focusRing,
);

function SlideText({ slide, href, first }: { slide: Slide; href: string; first: boolean }) {
  const items = (
    <>
      {/* Spacing: label → headline 20px, headline → line 16px, line → button 32px (tighter on short screens). */}
      <span
        data-hero-item
        className="mb-5 w-fit rounded-full bg-ink/30 px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-ivory ring-1 ring-ivory/25 backdrop-blur-md short:mb-3.5"
      >
        {slide.tag}
      </span>
      {/* Scales with both width and height: smaller on short laptop screens, larger on big ones. */}
      <h2
        data-hero-item
        className="max-w-[18ch] text-[clamp(2.125rem,min(5.2vw,8svh),4.5rem)] leading-[1.08] text-balance text-ivory"
      >
        {slide.title}
      </h2>
      {/* ~12 words per line at most. */}
      <p data-hero-item className="mt-4 max-w-[60ch] text-base text-ivory md:text-lg short:mt-3 short:md:text-base">
        {slide.subtitle}
      </p>
      <Link
        data-hero-item
        href={href}
        className={cn(
          "mt-8 flex h-12 w-fit items-center rounded-full bg-primary px-7 text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-hover short:mt-6 short:h-11",
          focusRing,
        )}
      >
        {slide.cta}
      </Link>
    </>
  );
  const className = "flex flex-col items-start";
  // The first slide's text fades up once on load (and respects the arrival rule).
  return first ? (
    <Reveal stagger immediate delay={0.2} className={className}>
      {items}
    </Reveal>
  ) : (
    <div className={className}>{items}</div>
  );
}

/**
 * Full-screen home hero: slow crossfading slides with a Ken Burns zoom, a
 * "01 / 04" counter with a progress line, arrows and swipe.
 *
 * The first slide is fully server-rendered; GSAP only starts in an effect
 * (no time reads during render, so no #419). Pauses when the tab is hidden
 * or the hero is off screen. Reduced motion: no zoom, no auto-advance.
 * While mounted it turns on the transparent header (`html.hero-header`).
 */
export default function Hero({ links }: { links: HeroLinks }) {
  const rootRef = useRef<HTMLElement>(null);
  const stepRef = useRef<(delta: number) => void>(() => {});
  const [index, setIndex] = useState(0);

  // Transparent header over the hero. Cleanup also runs when Cache
  // Components hides this page, so other pages keep the solid header.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("hero-header");
    return () => html.classList.remove("hero-header");
  }, []);

  useGSAP(
    (_context, contextSafe) => {
      const root = rootRef.current;
      if (!root) return;
      const els = gsap.utils.toArray<HTMLElement>("[data-slide]", root);
      const bar = root.querySelector<HTMLElement>("[data-progress]");
      const reduced = prefersReducedMotion();
      let current = 0;
      let visible = true;
      let timer: gsap.core.Tween | null = null;
      let zoom: gsap.core.Tween | null = null;

      const paused = () => !visible || document.hidden;

      const startZoom = (slide: HTMLElement) => {
        zoom?.kill();
        if (reduced) return;
        zoom = gsap.fromTo(
          slide.querySelector("[data-zoom]"),
          { scale: 1 },
          { scale: ZOOM_TO, duration: SLIDE_S + FADE_S, ease: "none" },
        );
        if (paused()) zoom.pause();
      };

      // One tween drives both the progress line and the advance.
      const startTimer = () => {
        timer?.kill();
        if (reduced || !bar) return;
        timer = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: SLIDE_S, ease: "none", onComplete: () => go(current + 1) });
        if (paused()) timer.pause();
      };

      const go = contextSafe!((to: number) => {
        const next = (to + els.length) % els.length;
        if (next === current) return;
        const from = els[current];
        const el = els[next];
        gsap.killTweensOf([from, el]);
        gsap.set(from, { zIndex: 1 });
        gsap.set(el, { zIndex: 2 });

        if (reduced) {
          gsap.set(from, { autoAlpha: 0 });
          gsap.set(el, { autoAlpha: 1 });
        } else {
          gsap.fromTo(
            el,
            { autoAlpha: 0 },
            {
              autoAlpha: 1,
              duration: FADE_S,
              ease: "power1.inOut",
              onComplete: () => {
                gsap.set(from, { autoAlpha: 0 });
                gsap.set(from.querySelector("[data-zoom]"), { scale: 1 });
              },
            },
          );
          gsap.fromTo(
            el.querySelectorAll("[data-hero-item]"),
            { autoAlpha: 0, y: MOTION.distance },
            { autoAlpha: 1, y: 0, duration: MOTION.duration, ease: MOTION.ease, stagger: MOTION.stagger * 1.5, delay: FADE_S * 0.35 },
          );
        }
        current = next;
        setIndex(next);
        startZoom(el);
        startTimer();
      });
      stepRef.current = (delta) => go(current + delta);

      const syncPause = () => {
        const p = paused();
        [timer, zoom].forEach((t) => (p ? t?.pause() : t?.resume()));
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPause();
      });
      io.observe(root);
      document.addEventListener("visibilitychange", syncPause);

      // Swipe (touch or pen): sideways only, page scroll stays vertical.
      let startX = 0;
      let startY = 0;
      let swiped = false;
      const onDown = (e: PointerEvent) => {
        if (e.pointerType === "mouse") return;
        startX = e.clientX;
        startY = e.clientY;
        swiped = false;
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerType === "mouse") return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(e.clientY - startY)) return;
        swiped = true;
        go(current + (dx < 0 ? 1 : -1));
      };
      // A swipe that ends on the button doesn't also open it.
      const onClick = (e: MouseEvent) => {
        if (!swiped) return;
        e.preventDefault();
        swiped = false;
      };
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("click", onClick, true);

      // Desktop parallax on the photos (outside the Ken Burns layer).
      const mm = gsap.matchMedia();
      mm.add(`${DESKTOP} and (not ${REDUCED_MOTION})`, () => {
        gsap.fromTo(
          gsap.utils.toArray("[data-parallax]", root),
          { yPercent: 0 },
          { yPercent: 12, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: true } },
        );
      });

      startZoom(els[0]);
      startTimer();

      return () => {
        io.disconnect();
        document.removeEventListener("visibilitychange", syncPause);
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("click", onClick, true);
        mm.revert();
        timer?.kill();
        zoom?.kill();
        stepRef.current = () => {};
      };
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative h-svh min-h-[32rem] w-full short:min-h-[25rem] touch-pan-y overflow-hidden bg-forest"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.key}
          data-slide
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${slides.length}`}
          aria-hidden={i !== index}
          inert={i !== index}
          // Only the first slide is visible before GSAP takes over.
          className={cn("absolute inset-0", i !== 0 && "invisible opacity-0")}
        >
          <div data-parallax className="absolute inset-0">
            <div data-zoom className="absolute inset-0">
              <Image
                src={slide.image}
                alt=""
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover"
                style={slide.focus ? { objectPosition: slide.focus } : undefined}
              />
            </div>
          </div>

          {/* Readability: a band under the header, and a wash behind the text (AA checked over white). */}
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-60 bg-linear-to-b from-ink/80 via-ink/80 via-55% to-transparent" />
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-forest/60 to-transparent to-60%" />
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/70 via-40% to-transparent to-75%" />
          {/* Seamless edge: the last 96px fade into the page color, so the hero has no visible bottom line. */}
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-background to-transparent" />

          {/* Same container as the header logo. The button ends 120px above the bottom; the controls sit below it. */}
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-page px-4 pb-30 sm:px-6 lg:px-8">
            <SlideText slide={slide} href={links[slide.key]} first={i === 0} />
          </div>
        </div>
      ))}

      {/* Counter, progress and arrows, 32px from the bottom: under the text on mobile, bottom-right on desktop. */}
      <div className="absolute inset-x-0 bottom-8 z-10 mx-auto flex max-w-page px-4 sm:px-6 md:justify-end lg:px-8">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => stepRef.current(-1)} aria-label="Previous slide" className={glassButton}>
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <div className="flex w-24 flex-col gap-2">
            <p className="text-center text-sm font-medium tabular-nums tracking-wider text-ivory">
              <span className="sr-only">Slide </span>
              {pad(index + 1)} <span aria-hidden="true">/</span>
              <span className="sr-only"> of </span> {pad(slides.length)}
            </p>
            <span aria-hidden="true" className="h-px overflow-hidden bg-ivory/30 motion-reduce:hidden">
              <span data-progress className="block h-full origin-left scale-x-0 bg-ivory" />
            </span>
          </div>
          <button type="button" onClick={() => stepRef.current(1)} aria-label="Next slide" className={glassButton}>
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>

      {/* "Scroll" cue: fades out once the page scrolls (HeaderScroll sets html.page-scrolled).
          Hidden on phones, where the controls take the bottom row. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 sm:flex flex-col items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-ivory transition-opacity duration-(--duration-slow) [html.page-scrolled_&]:opacity-0"
      >
        Scroll
        <span className="relative h-8 w-px overflow-hidden bg-ivory/30">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-scroll-cue bg-ivory motion-reduce:animate-none" />
        </span>
      </div>
    </section>
  );
}
