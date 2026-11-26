import Link from "next/link";
import { cacheLife } from "next/cache";
import Container from "@/components/ui/Container";
import { getCategories } from "@/lib/api";
import { cn, focusRing } from "@/lib/cn";
import type { Category } from "@/lib/types";
import Logo from "./Logo";

const helpLinks = [
  { label: "Shipping & delivery", href: "/help/shipping" },
  { label: "Returns & refunds", href: "/help/returns" },
  { label: "FAQ", href: "/help/faq" },
  { label: "Contact us", href: "/help/contact" },
];

const linkClass = cn(
  "rounded-sm text-sm text-text-muted transition-colors hover:text-primary",
  focusRing,
);

function LinkList({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h2 className="mb-4 font-sans text-sm font-semibold text-text">{title}</h2>
      <ul className="flex flex-col gap-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function Footer() {
  "use cache";
  cacheLife("days");

  let categories: Category[] = [];
  try {
    categories = (await getCategories()).data.slice(0, 6);
  } catch {
    // Footer still renders (without category links) if the API is down.
  }

  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <Logo className="w-fit" />
          <p className="max-w-xs text-sm text-text-muted">
            Everyday essentials, thoughtfully chosen and delivered to your door.
          </p>
        </div>

        {categories.length > 0 && (
          <LinkList
            title="Categories"
            links={categories.map((c) => ({
              label: c.name,
              href: `/products?category=${c._id}`,
            }))}
          />
        )}

        <LinkList title="Help" links={helpLinks} />
      </Container>

      <div className="border-t border-border">
        <Container className="py-5 text-xs text-text-muted">
          © {new Date().getFullYear()} FreshCart. All rights reserved.
        </Container>
      </div>
    </footer>
  );
}
