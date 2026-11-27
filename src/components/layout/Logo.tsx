import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";

/** `dark`: ivory, for the dark footer. */
export default function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <Link
      href="/"
      aria-label="FreshCart home"
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-md",
        tone === "dark" ? "text-background" : "text-primary",
        focusRing,
        className,
      )}
    >
      <ShoppingBasket aria-hidden="true" className="size-7" strokeWidth={1.75} />
      <span className="font-heading text-2xl font-semibold tracking-tight">FreshCart</span>
    </Link>
  );
}
