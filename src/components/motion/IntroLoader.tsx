"use client";

import { useEffect } from "react";
import BrandLoader from "@/components/ui/BrandLoader";

/** Longest the intro may stay (from navigation start). CSS enforces it too. */
const MAX_MS = 1200;
const FADE_MS = 300;

/**
 * Short branded intro on the first visit of a session. The inline head
 * script decides (sets `html.intro`); without it this renders nothing
 * visible. It leaves as soon as the page has loaded, at most after 1.2s.
 */
export default function IntroLoader() {
  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("intro")) return;

    let removeTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      html.classList.add("intro-done");
      removeTimer = setTimeout(() => html.classList.remove("intro", "intro-done"), FADE_MS);
    };

    if (document.readyState === "complete") {
      finish();
      return () => clearTimeout(removeTimer);
    }
    const capTimer = setTimeout(finish, Math.max(0, MAX_MS - performance.now()));
    const onLoad = () => {
      clearTimeout(capTimer);
      finish();
    };
    window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.removeEventListener("load", onLoad);
      clearTimeout(capTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  return (
    <div data-intro aria-hidden="true" className="fixed inset-0 z-[60] items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <BrandLoader decorative />
        <span className="font-heading text-2xl font-semibold tracking-tight text-primary">FreshCart</span>
      </div>
    </div>
  );
}
