"use client";

import { Minus, Plus } from "lucide-react";
import { cn, focusRing } from "@/lib/cn";

/** − value + control. Buttons stay 44px on "md", 36px on "sm". */
export default function QuantityStepper({
  value,
  max,
  min = 1,
  onChange,
  size = "md",
  label = "Quantity",
}: {
  value: number;
  max: number;
  min?: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
  label?: string;
}) {
  const button = cn(
    "flex items-center justify-center rounded-full text-text transition-colors hover:bg-sage-light hover:text-primary disabled:pointer-events-none disabled:opacity-40",
    size === "sm" ? "size-9" : "size-11",
    focusRing,
  );

  return (
    <div role="group" aria-label={label} className="flex w-fit items-center rounded-full border border-border bg-surface p-0.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className={button}
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <output
        aria-live="polite"
        className={cn("text-center font-semibold text-text", size === "sm" ? "min-w-8 text-sm" : "min-w-10 text-base")}
      >
        {value}
      </output>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={button}
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
