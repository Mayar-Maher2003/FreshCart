import { ShoppingBasket } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The FreshCart basket drawing its outline in a slow loop (globals.css,
 * "Brand loader"). For full-section waits where a skeleton doesn't fit.
 * Pass `decorative` when something else already announces the wait.
 */
export default function BrandLoader({
  label,
  decorative = false,
  className,
}: {
  label?: string;
  decorative?: boolean;
  className?: string;
}) {
  return (
    <div
      role={decorative ? undefined : "status"}
      aria-hidden={decorative || undefined}
      className={cn("flex flex-col items-center gap-4 text-center", className)}
    >
      <span className="brand-loader flex size-18 items-center justify-center rounded-full bg-sage-light text-primary">
        <ShoppingBasket aria-hidden="true" className="size-9" strokeWidth={1.75} />
      </span>
      {label ? <p className="text-sm text-text-muted">{label}</p> : <span className="sr-only">Loading</span>}
    </div>
  );
}
