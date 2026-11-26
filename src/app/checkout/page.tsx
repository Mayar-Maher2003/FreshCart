import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import PageTransition from "@/components/motion/PageTransition";
import Card from "@/components/ui/Card";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import { ApiError } from "@/lib/api";
import { loadCheckout, type CheckoutData } from "@/lib/orders";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Checkout" };

function CheckoutSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:gap-8" aria-busy="true">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="h-40 rounded-lg" />
      </div>
      <Skeleton className="h-96 rounded-lg" />
    </div>
  );
}

function LoadError() {
  return (
    <Card className="flex flex-col items-center gap-3 p-10 text-center">
      <h2 className="text-xl">We couldn&apos;t load checkout</h2>
      <p className="text-sm text-text-muted">Please check your connection and try again.</p>
      {/* A full reload, so the server fetches everything again */}
      <a href="/checkout" className="mt-2 text-sm font-medium text-primary underline underline-offset-4">
        Try again
      </a>
    </Card>
  );
}

/** Cookies + live cart data, so it streams in behind the skeleton. */
async function CheckoutContent() {
  const user = await requireUser("/checkout");

  let data: CheckoutData | null;
  try {
    data = await loadCheckout(user.id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/login?redirect=/checkout");
    return <LoadError />;
  }
  // Nothing to buy (or every item sold out): back to the cart.
  if (!data) redirect("/cart");

  return <CheckoutForm data={data} />;
}

export default function CheckoutPage() {
  return (
    <PageTransition>
      <Container className="py-8">
        <h1 className="mb-6 text-3xl md:text-4xl">Checkout</h1>
        <Suspense fallback={<CheckoutSkeleton />}>
          <CheckoutContent />
        </Suspense>
      </Container>
    </PageTransition>
  );
}
