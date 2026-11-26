"use client";

import { useState } from "react";
import Stars from "@/components/Stars";
import Button from "@/components/ui/Button";
import type { Review } from "@/lib/types";

const STEP = 5;
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC", // same output on server and client (no hydration mismatch)
});

/** Reviews arrive sorted newest first. Shows 5, then 5 more per click. */
export default function ReviewList({ reviews }: { reviews: Review[] }) {
  const [visible, setVisible] = useState(STEP);
  const remaining = reviews.length - visible;

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-border">
        {reviews.slice(0, visible).map((r) => (
          <li key={r._id} className="flex flex-col gap-1.5 py-5 first:pt-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-text">{r.user?.name ?? "Customer"}</p>
              <time dateTime={r.createdAt} className="text-xs text-text-muted">
                {dateFormat.format(new Date(r.createdAt))}
              </time>
            </div>
            <div className="flex items-center gap-2">
              <Stars value={r.rating} />
              <span className="sr-only">{r.rating} out of 5 stars</span>
            </div>
            {r.review && <p className="break-words text-sm text-text">{r.review}</p>}
          </li>
        ))}
      </ul>

      {remaining > 0 && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => setVisible((v) => v + STEP)}>
          Show more ({remaining})
        </Button>
      )}
    </div>
  );
}
