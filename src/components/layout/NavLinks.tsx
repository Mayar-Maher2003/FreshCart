"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn, focusRing } from "@/lib/cn";
import { SHOW_DISCOUNTS } from "@/lib/config";

export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Categories", href: "/categories" },
  { label: "Brands", href: "/brands" },
  ...(SHOW_DISCOUNTS ? [{ label: "Offers", href: "/products?offers=true" }] : []),
];

type NavLinksProps = {
  variant: "row" | "menu";
  onNavigate?: () => void;
};

type Location = { pathname: string; offers: boolean } | null;

function isActive(location: Location, href: string) {
  if (!location) return false;
  const { pathname, offers } = location;
  if (href === "/") return pathname === "/";
  if (href.startsWith("/products?offers")) return pathname === "/products" && offers;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Links({ variant, onNavigate, location }: NavLinksProps & { location: Location }) {
  const isRow = variant === "row";

  return (
    <ul className={isRow ? "flex items-center gap-1" : "flex flex-col gap-1"}>
      {navLinks.map(({ label, href }) => {
        const active = isActive(location, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "block rounded-md font-medium transition-ui",
                focusRing,
                active ? "text-primary" : "text-text hover:text-primary",
                isRow
                  ? cn(
                      "px-3 py-2 text-sm",
                      active && "bg-sage-light",
                      // Over the home hero: ivory, glass for hover and the current page.
                      "over-hero:text-background over-hero:hover:bg-surface/15",
                      active && "over-hero:bg-surface/15",
                    )
                  : cn("px-4 py-3 text-base hover:bg-sage-light", active && "bg-sage-light"),
              )}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveLinks(props: NavLinksProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return <Links {...props} location={{ pathname, offers: searchParams.get("offers") === "true" }} />;
}

// usePathname/useSearchParams can suspend with cacheComponents, so render
// plain links until the location is known.
export default function NavLinks(props: NavLinksProps) {
  return (
    <Suspense fallback={<Links {...props} location={null} />}>
      <ActiveLinks {...props} />
    </Suspense>
  );
}
