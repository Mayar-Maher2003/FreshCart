/** Join class names, skipping falsy values. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Header icon buttons over the home hero: ivory, with a soft glass hover (globals.css, `over-hero`). */
export const overHeroIcon =
  "over-hero:text-ivory over-hero:hover:bg-ivory/15 over-hero:hover:text-ivory";

/**
 * Round icon chip over a product card image (the heart + Quick View eye pair):
 * 36px visible, a 44px tap area (the invisible ::before), and a subtle hover
 * on a mouse (a slightly darker fill + a tiny scale), no color switch.
 * Text color is set by each button (the saved heart is primary).
 */
export const iconChip =
  "relative size-9 bg-surface shadow-sm before:absolute before:-inset-1 before:rounded-full pointer-fine:hover:bg-sage-light pointer-fine:motion-safe:hover:scale-105";

/** Shared keyboard focus ring for every interactive element. */
export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";
