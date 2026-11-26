import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Lift slightly on hover, for clickable cards. */
  interactive?: boolean;
};

export default function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface shadow-sm",
        interactive &&
          "transition-[box-shadow,translate] duration-(--duration-slow) ease-out hover:shadow-md motion-safe:hover:-translate-y-0.5",
        className,
      )}
      {...props}
    />
  );
}
