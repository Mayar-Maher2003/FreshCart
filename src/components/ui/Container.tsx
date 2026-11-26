import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Centers content at the page width with consistent side padding. */
export default function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-page px-4 sm:px-6 lg:px-8", className)} {...props} />;
}
