import type { Metadata } from "next";
import { Suspense } from "react";
import RedirectIfLoggedIn from "@/components/auth/RedirectIfLoggedIn";
import LoginForm from "@/components/auth/LoginForm";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = { title: "Log in" };

// Streams in: the session check reads cookies, and the form reads ?redirect=.
// Already logged in? Straight to ?redirect= (or home).
export default function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <PageTransition>
      <Suspense>
        <RedirectIfLoggedIn searchParams={searchParams}>
          <LoginForm />
        </RedirectIfLoggedIn>
      </Suspense>
    </PageTransition>
  );
}
