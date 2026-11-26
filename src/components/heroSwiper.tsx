"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import Badge from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import Container from "@/components/ui/Container";

const slides = [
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
  {
    tag: "Limited Offer",
    title: "Up to 40% Off",
    subtitle: "Big savings across all categories. This week only.",
    cta: "See Offers",
    key: "offers",
    image: "/assets/offer.avif",
    sale: true,
  },
] as const;

export type HeroLinks = Record<(typeof slides)[number]["key"], string>;

export default function AutoPlaySlider({ links }: { links: HeroLinks }) {
  return (
    <Container className="py-6">
      <Swiper
        modules={[Autoplay, Pagination]}
        slidesPerView={1}
        pagination={{ clickable: true }}
        autoplay={{
          delay: 4000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        speed={700}
        loop
        className="overflow-hidden rounded-xl shadow-md [&_.swiper-pagination-bullet]:transition-all [&_.swiper-pagination-bullet-active]:w-6 [&_.swiper-pagination-bullet-active]:rounded-full"
        style={
          {
            "--swiper-pagination-color": "var(--sage)",
            "--swiper-pagination-bullet-inactive-color": "var(--on-primary)",
            "--swiper-pagination-bullet-inactive-opacity": "0.6",
            "--swiper-pagination-bottom": "20px",
          } as CSSProperties
        }
      >
        {slides.map((slide, i) => (
          <SwiperSlide key={slide.title}>
            <div className="relative h-82 bg-primary md:h-102">
              <Image
                src={slide.image}
                alt=""
                fill
                priority={i === 0}
                sizes="(max-width: 1280px) 100vw, 1280px"
                className="object-cover object-center"
              />

              {/* Green wash keeps white text readable over any photo */}
              <div className="absolute inset-0 bg-linear-to-r from-primary/90 via-primary/65 to-primary/10" />

              <div className="relative flex h-full max-w-xl flex-col justify-center gap-4 p-8 md:p-14">
                <Badge
                  variant={"sale" in slide ? "danger" : "neutral"}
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
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </Container>
  );
}
