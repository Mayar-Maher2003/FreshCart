import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { cn, focusRing } from "@/lib/cn";

/** Small uppercase label above a title. `dark`: sage on the dark bands; otherwise primary on ivory. */
export function Eyebrow({ children, tone = "light", className }: { children: string; tone?: "light" | "dark"; className?: string }) {
  return (
    <p
      className={cn(
        "text-xs font-semibold uppercase tracking-[0.18em]",
        tone === "dark" ? "text-sage" : "text-primary",
        className,
      )}
    >
      {children}
    </p>
  );
}

export default function SectionHeader({
  title,
  eyebrow,
  href,
  linkLabel = "View all",
  tone = "light",
  align = "start",
}: {
  title: string;
  eyebrow?: string;
  href?: string;
  linkLabel?: string;
  /** dark: ivory title and link, sage eyebrow (for dark backgrounds). */
  tone?: "light" | "dark";
  /** center: home style, the title between two thin lines, eyebrow above and link below. */
  align?: "start" | "center";
}) {
  const dark = tone === "dark";

  if (align === "center") {
    const line = "h-px max-w-10 flex-1 bg-border md:max-w-40";
    return (
      <Reveal stagger className="mb-8 flex flex-col items-center gap-3 text-center md:mb-10">
        {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
        <div className="flex w-full items-center justify-center gap-4 md:gap-6">
          <span aria-hidden="true" className={line} />
          <h2 className={cn("text-2xl sm:text-3xl md:text-4xl", dark && "text-background")}>{title}</h2>
          <span aria-hidden="true" className={line} />
        </div>
        {href && (
          <Link
            href={href}
            className={cn(
              "inline-flex items-center gap-1 rounded-sm py-1 text-sm font-medium",
              dark ? "text-background hover:text-sage-light" : "text-primary hover:text-primary-hover",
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

  return (
    // Title, then the link, fade up as the section scrolls in.
    <Reveal stagger className="mb-6 flex items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
        <h2 className={cn("text-2xl md:text-3xl", dark && "text-background")}>{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-sm py-1 text-sm font-medium",
            dark ? "text-background hover:text-sage-light" : "text-primary hover:text-primary-hover",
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
