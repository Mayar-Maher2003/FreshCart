"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import Swiper from "swiper";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import Badge from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";
import Container from "@/components/ui/Container";
import { SHOW_DISCOUNTS } from "@/lib/config";
import { DESKTOP, gsap, REDUCED_MOTION, useGSAP } from "@/lib/motion";

const slides: Slide[] = [
  {
    tag: "New Season",
    title: "Fresh Styles for Every Day",
    subtitle: "Discover the latest fashion picks at prices you'll love.",
    cta: "Shop Fashion",
    key: "fashion",
    image: "/assets/clothes.avif",
  },
  {
    tag: "Electronics",
    title: "Tech That Keeps Up With You",
    subtitle: "Headphones, smartwatches and more, all in one place.",
    cta: "Shop Electronics",
    key: "electronics",
    image: "/assets/electronics.jpg",
  },
  {
    tag: "Beauty & Health",
    title: "Your Glow Starts Here",
    subtitle: "Gentle, effective skincare for your daily routine.",
    cta: "Shop Skincare",
    key: "beauty",
    image: "/assets/beauty-health.avif",
  },
  // Last slide: the sale message only while sale prices are shown (lib/config).
  SHOW_DISCOUNTS
    ? {
        tag: "Limited Offer",
        title: "Up to 40% Off",
        subtitle: "Big savings across all categories. This week only.",
        cta: "See Offers",
        key: "offers",
        image: "/assets/offer.avif",
        sale: true,
      }
    : {
        tag: "Free Delivery",
        title: "Delivered to Your Door, Free",
        subtitle: "Free delivery on every order. Pay by card or cash on delivery.",
        cta: "Start Shopping",
        key: "all",
        image: "/assets/offer.avif",
      },
];

type Slide = {
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  key: keyof HeroLinks;
  image: string;
  sale?: boolean;
};

export type HeroLinks = { fashion: string; electronics: string; beauty: string; offers: string; all: string };

/** The first slide's text fades up softly on load; the others just slide in. */
function SlideText({ animate, children }: { animate: boolean; children: ReactNode }) {
  const className = "relative flex h-full max-w-xl flex-col justify-center gap-4 p-8 md:p-14";
  return animate ? (
    <Reveal stagger immediate delay={0.15} className={className}>
      {children}
    </Reveal>
  ) : (
    <div className={className}>{children}</div>
  );
}

/**
 * Home hero slider.
 *
 * The markup below is the same DOM Swiper's React wrapper renders
 * (.swiper > .swiper-wrapper > .swiper-slide, .swiper-pagination), so the
 * server renders the hero in full. Swiper itself starts in an effect: its
 * Autoplay module reads the current time (`new Date()`) as soon as it's
 * created, and the React wrapper creates it during render. With Cache
 * Components, a time read during server rendering aborts the boundary and
 * React falls back to client rendering (error #419).
 */
export default function AutoPlaySlider({ links }: { links: HeroLinks }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const swiperRef = useRef<HTMLDivElement>(null);
  const paginationRef = useRef<HTMLDivElement>(null);

  // Browser only. Also re-runs when Cache Components shows the route again
  // (destroy() restores the slides' order and styles first).
  useEffect(() => {
    const el = swiperRef.current;
    if (!el) return;
    const swiper = new Swiper(el, {
      modules: [Autoplay, Pagination],
      slidesPerView: 1,
      speed: 700,
      // Whole-pixel slide sizes and offsets: no 1px sliver of the next slide at odd widths.
      roundLengths: true,
      loop: true,
      pagination: { el: paginationRef.current, clickable: true },
      autoplay: {
        delay: 4000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
      },
    });
    return () => {
      swiper.destroy(true, true);
    };
  }, []);

  // Subtle parallax on the photos: md+ only, never with reduced motion.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${DESKTOP} and (not ${REDUCED_MOTION})`, () => {
        gsap.fromTo(
          "[data-parallax]",
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: "none",
            scrollTrigger: { trigger: rootRef.current, start: "top top", end: "bottom top", scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <Container ref={rootRef} className="py-6">
      <div
        ref={swiperRef}
        className="swiper overflow-hidden rounded-xl shadow-md [&_.swiper-pagination-bullet]:transition-all [&_.swiper-pagination-bullet-active]:w-6 [&_.swiper-pagination-bullet-active]:rounded-full"
        style={
          {
            // Dots: white on the dark green wash. Active is solid, inactive is softer.
            "--swiper-pagination-color": "var(--on-primary)",
            "--swiper-pagination-bullet-inactive-color": "var(--on-primary)",
            "--swiper-pagination-bullet-inactive-opacity": "0.5",
            "--swiper-pagination-bullet-opacity": "1",
            "--swiper-pagination-bottom": "20px",
          } as CSSProperties
        }
      >
        <div className="swiper-wrapper">
          {slides.map((slide, i) => (
            <div key={slide.title} className="swiper-slide">
              {/* overflow-hidden: the oversized parallax photo stays inside its own slide (otherwise the next slide peeks in) */}
              <div className="relative h-82 overflow-hidden bg-primary md:h-102">
                {/* Slightly oversized on md+ so the parallax never shows an edge */}
                <div data-parallax className="absolute inset-0 md:scale-110">
                  <Image
                    src={slide.image}
                    alt=""
                    fill
                    priority={i === 0}
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="object-cover object-center"
                  />
                </div>

                {/* Green wash keeps white text readable over any photo */}
                <div className="absolute inset-0 bg-linear-to-r from-primary/90 via-primary/65 to-primary/10" />

                <SlideText animate={i === 0}>
                  <Badge
                    variant={slide.sale ? "danger" : "neutral"}
                    className="uppercase tracking-wider"
                  >
                    {slide.tag}
                  </Badge>

                  <h2 className="text-3xl text-on-primary md:text-5xl md:leading-tight">
                    {slide.title}
                  </h2>

                  <p className="text-base text-on-primary md:text-lg">{slide.subtitle}</p>

                  <Link
                    href={links[slide.key]}
                    className={buttonStyles({ variant: "secondary", size: "lg", className: "mt-2 w-fit" })}
                  >
                    {slide.cta}
                  </Link>
                </SlideText>
              </div>
            </div>
          ))}
        </div>
        <div ref={paginationRef} className="swiper-pagination" />
      </div>
    </Container>
  );
}
