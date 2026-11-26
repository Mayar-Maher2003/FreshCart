import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";

// Replaces Next's built-in 404, whose inline <style> sets
// `body { background: #000 }` under prefers-color-scheme: dark. With
// cacheComponents, hidden routes stay in the DOM, so that style leaked
// onto Home after client-side navigation.
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <h1 className="text-5xl text-primary">404</h1>
      <p className="text-text-muted">We couldn&apos;t find that page.</p>
      <Link href="/" className={buttonStyles({ className: "mt-2" })}>
        Back to home
      </Link>
    </div>
  );
}
