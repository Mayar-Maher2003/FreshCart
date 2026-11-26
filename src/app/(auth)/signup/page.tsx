import type { Metadata } from "next";
import { Suspense } from "react";
import RedirectIfLoggedIn from "@/components/auth/RedirectIfLoggedIn";
import SignupForm from "@/components/auth/SignupForm";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = { title: "Create account" };

// Streams in: the session check reads cookies, and the form reads ?redirect=.
// Already logged in? Straight to ?redirect= (or home).
export default function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <PageTransition>
      <Suspense>
        <RedirectIfLoggedIn searchParams={searchParams}>
          <SignupForm />
        </RedirectIfLoggedIn>
      </Suspense>
    </PageTransition>
  );
}
