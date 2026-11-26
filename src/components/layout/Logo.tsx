import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";

export default function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="FreshCart home"
      className={cn("flex shrink-0 items-center gap-2 rounded-md text-primary", focusRing, className)}
    >
      <ShoppingBasket aria-hidden="true" className="size-7" strokeWidth={1.75} />
      <span className="font-heading text-2xl font-semibold tracking-tight">FreshCart</span>
    </Link>
  );
}
