import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import SessionBridge from "@/components/layout/SessionBridge";
import TopBar from "@/components/layout/TopBar";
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-text">
        <TopBar />
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
        <Footer />
        <Toaster />
        {/* Verifies the session cookie per request; streams in without blocking the page */}
        <Suspense fallback={null}>
          <SessionBridge />
        </Suspense>
      </body>
    </html>
  );
}
