import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "neutral" | "sage" | "primary" | "danger";

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-sage-light text-text",
  sage: "bg-sage text-text",
  primary: "bg-primary text-on-primary",
  danger: "bg-danger text-on-danger", // sale / discount only
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant };

export default function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
