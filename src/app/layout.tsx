import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import SessionBridge from "@/components/layout/SessionBridge";
import TopBar from "@/components/layout/TopBar";
import SmoothScroll from "@/components/motion/SmoothScroll";
import Toaster from "@/components/Toaster";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FreshCart",
    template: "%s · FreshCart",
  },
  description: "Shop fashion, electronics, beauty and more. Simple, calm, delivered.",
};

export const viewport: Viewport = {
  colorScheme: "only light",
};

/**
 * Runs before first paint: turns on reveal animations only when JS works and
 * the user hasn't asked for reduced motion. Without the class, all content
 * simply shows (globals.css, "Scroll reveals").
 */
const motionScript = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("motion")}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: motionScript adds a class before React hydrates.
    <html
      lang="en"
      className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to
          <body> before React hydrates. This only ignores <body>'s own attributes;
          mismatches anywhere inside are still reported. */}
      <body className="flex min-h-full flex-col bg-background font-sans text-text" suppressHydrationWarning>
        <TopBar />
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
        <Footer />
        <Toaster />
        {/* Verifies the session cookie per request; streams in without blocking the page */}
        <Suspense fallback={null}>
          <SessionBridge />
        </Suspense>
        {/* Smooth scrolling + scroll on route change; reads the pathname, so it's in Suspense */}
        <Suspense fallback={null}>
          <SmoothScroll />
        </Suspense>
      </body>
    </html>
  );
}
