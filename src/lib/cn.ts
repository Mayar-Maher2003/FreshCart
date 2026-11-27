/** Join class names, skipping falsy values. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Header icon buttons over the home hero: ivory, with a soft glass hover (globals.css, `over-hero`). */
export const overHeroIcon =
  "over-hero:text-background over-hero:hover:bg-surface/15 over-hero:hover:text-background";

/** Shared keyboard focus ring for every interactive element. */
export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
