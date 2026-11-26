import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { cn, focusRing } from "@/lib/cn";

export default function SectionHeader({
  title,
  href,
  linkLabel = "View all",
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    // Title, then the link, fade up as the section scrolls in.
    <Reveal stagger className="mb-5 flex items-end justify-between gap-4">
      <h2 className="text-2xl md:text-3xl">{title}</h2>
      {href && (
        <Link
          href={href}
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-sm py-1 text-sm font-medium text-primary hover:text-primary-hover",
            focusRing,
          )}
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </Reveal>
  );
}
