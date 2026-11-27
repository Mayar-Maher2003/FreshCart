import Link from "next/link";
import { cacheLife } from "next/cache";
import { Fragment } from "react";
import Container from "@/components/ui/Container";
import { cn, focusRing } from "@/lib/cn";

const links = [
  { label: "Shop", href: "/products" },
  { label: "Categories", href: "/categories" },
  { label: "Brands", href: "/brands" },
  { label: "My orders", href: "/orders" },
];

/**
 * One-row footer (stacked and centered on mobile), on the page's ivory with a
 * sage top border. Primary on ivory (11.0:1); links darken to charcoal (12.4:1) as their underline fades,
 * with the shared transition. Cached for days: the year is read from the clock.
 */
export default async function Footer() {
  "use cache";
  cacheLife("days");

  return (
    <footer className="mt-12 border-t border-glass-border bg-background text-xs font-medium uppercase tracking-[0.14em] text-text-muted">
      <Container className="flex flex-col items-center gap-4 py-6 text-center md:min-h-15 md:flex-row md:justify-between md:gap-6 md:py-0 md:text-left">
        <p>© {new Date().getFullYear()} FreshCart</p>

        <nav aria-label="Footer">
          {/* Dots only from sm up: when the links wrap on a phone, a dot would dangle at a line end. */}
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:gap-x-3">
            {links.map((link, i) => (
              <Fragment key={link.href}>
                {i > 0 && <li aria-hidden="true" className="hidden size-1 rounded-full bg-text-muted/50 sm:block" />}
                <li>
                  <Link
                    href={link.href}
                    className={cn(
                      "rounded-sm  decoration-text-muted/40  hover:text-text hover:decoration-transparent",
                      focusRing,
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              </Fragment>
            ))}
          </ul>
        </nav>

        <p>All rights reserved</p>
      </Container>
    </footer>
  );
}
