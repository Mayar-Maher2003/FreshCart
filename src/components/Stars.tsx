import { Star } from "lucide-react";
import { cn } from "@/lib/cn";

/** Five stars, filled to the rounded rating. Decorative: pair with text for screen readers. */
export default function Stars({ value, className }: { value: number; className?: string }) {
  const filled = Math.round(value);
  return (
    <span className="flex text-primary" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={cn("size-3.5", i < filled && "fill-current", className)} strokeWidth={1.75} />
      ))}
    </span>
  );
}
