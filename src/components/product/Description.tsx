"use client";

import { useEffect, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/cn";

/** Clamped to 4 lines; "Read more" only appears when the text is longer. */
export default function Description({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <p
        ref={ref}
        id="product-description"
        className={cn("whitespace-pre-line text-base text-text-muted", !expanded && "line-clamp-4")}
      >
        {text}
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-controls="product-description"
          className={cn("mt-1 rounded-sm py-1 text-sm font-medium text-primary hover:text-primary-hover", focusRing)}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
