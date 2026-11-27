import Link from "next/link";
import type { ReactNode } from "react";
import { Heart, ShoppingCart } from "lucide-react";
import Container from "@/components/ui/Container";
import { cn, focusRing, overHeroIcon } from "@/lib/cn";
import AccountMenu from "./AccountMenu";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import NavLinks from "./NavLinks";
import SearchForm from "./SearchForm";
import { CartCountBadge, WishlistCountBadge } from "./CountBadges";

const iconLink = cn(
  "relative rounded-full p-2.5 text-text transition-ui hover:bg-sage-light hover:text-primary",
  overHeroIcon,
  focusRing,
);

function IconLink({
  href,
  label,
  badge,
  className,
  children,
  ...props
}: {
  href: string;
  label: string;
  badge?: ReactNode;
  className?: string;
  children: ReactNode;
  "data-cart-target"?: boolean;
}) {
  return (
    <Link href={href} className={cn(iconLink, className)} {...props}>
      {children}
      <span className="sr-only">{label}</span>
      {badge}
    </Link>
  );
}

export default function Header() {
  return (
    // Named so it stays still while pages crossfade (globals.css); measured for anchor offsets.
    // On home it's fixed and transparent over the hero until scrolled (globals.css, "Header over the hero").
    <header
      data-site-header
      className="sticky top-0 z-40 border-b border-border bg-surface [view-transition-name:site-header]"
    >
      <Container className="flex flex-wrap items-center gap-x-6 gap-y-3 py-3">
        <Logo className="transition-ui duration-(--duration-slow) over-hero:text-background" />

        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks variant="row" />
        </nav>

        {/* Own row on mobile so search is always reachable */}
        <SearchForm className="order-last w-full md:order-none md:flex-1 lg:max-w-md lg:ml-auto" />

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <IconLink href="/wishlist" label="Wishlist" badge={<WishlistCountBadge />} className="hidden sm:block">
            <Heart aria-hidden="true" className="size-5.5" />
          </IconLink>
          {/* data-cart-target: where "Add to Cart" images fly to (lib/fly) */}
          <IconLink href="/cart" label="Cart" badge={<CartCountBadge />} data-cart-target>
            <ShoppingCart aria-hidden="true" className="size-5.5" />
          </IconLink>
          <div className="hidden sm:block">
            <AccountMenu />
          </div>
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
