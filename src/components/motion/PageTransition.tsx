import { ViewTransition, type ReactNode } from "react";

/**
 * Soft crossfade between routes (~280ms, no sliding). Wraps each page, not
 * the layout: layouts persist, so enter/exit would never fire there.
 * Search-param changes (e.g. /products filters) keep the same page instance,
 * so they don't crossfade. Unsupported browsers just switch instantly.
 * CSS: `.vt-page-in` / `.vt-page-out` in globals.css.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="vt-page-in" exit="vt-page-out" default="none">
      {children}
    </ViewTransition>
  );
}
