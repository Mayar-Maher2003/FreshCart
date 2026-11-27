import { cn } from "@/lib/cn";

const MESSAGES = ["Free delivery on every order"];

/** The messages, each followed by a small dot (the dot also sits between loops). */
function Group({ hidden = false, className }: { hidden?: boolean; className?: string }) {
  return (
    <ul aria-hidden={hidden || undefined} className={cn("flex shrink-0 items-center", className)}>
      {MESSAGES.map((m, i) => (
        <li
          key={m}
          // Reduced motion, small screens: only the first message.
          className={cn("flex shrink-0 items-center", i > 0 && "motion-reduce:max-sm:hidden")}
        >
          {m}
          <span
            aria-hidden="true"
            className={cn("mx-6 size-1 rounded-full bg-on-primary/60", i === MESSAGES.length - 1 && "motion-reduce:hidden")}
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * News-ticker top bar: right → left in a seamless loop, paused on hover.
 * Each half repeats the messages so it's always wider than the screen;
 * the second half is identical, so moving by -50% loops without a jump.
 * Reduced motion: a still, centered line.
 */
export default function TopBar() {
  const half = (hidden: boolean) => (
    <div className="flex shrink-0 motion-reduce:contents">
      <Group hidden={hidden} />
      {[1, 2, 3].map((n) => (
        <Group key={n} hidden className="motion-reduce:hidden" />
      ))}
    </div>
  );

  return (
    <div className="group overflow-hidden bg-primary py-2 text-xs font-medium tracking-wide text-on-primary">
      <div className="flex w-max animate-ticker group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center">
        {half(false)}
        <div className="flex shrink-0 motion-reduce:hidden">{half(true)}</div>
      </div>
    </div>
  );
}
