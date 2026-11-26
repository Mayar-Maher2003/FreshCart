import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShoppingBag } from "lucide-react";
import RequireSession from "@/components/RequireSession";
import { buttonStyles } from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "Checkout" };

// Placeholder: address, payment and order confirmation come next.
export default function CheckoutPage() {
  return (
    <Container className="flex flex-col items-center gap-3 py-24 text-center">
      <Suspense fallback={<Skeleton className="h-40 w-full max-w-md" />}>
        <RequireSession path="/checkout">
          {(name) => (
            <>
              <ShoppingBag aria-hidden="true" className="size-10 text-sage" strokeWidth={1.5} />
              <h1 className="text-3xl">Checkout is almost ready</h1>
              <p className="max-w-sm text-text-muted">
                Thanks, {name.split(" ")[0]}. Your cart is saved to your account. Checkout opens very soon.
              </p>
              <Link href="/cart" className={buttonStyles({ variant: "outline", className: "mt-2" })}>
                Back to cart
              </Link>
            </>
          )}
        </RequireSession>
      </Suspense>
    </Container>
  );
}
