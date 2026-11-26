import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Package } from "lucide-react";
import RequireSession from "@/components/RequireSession";
import { buttonStyles } from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "My orders" };

// Placeholder until checkout exists.
export default function OrdersPage() {
  return (
    <Container className="flex flex-col items-center gap-3 py-24 text-center">
      <Suspense fallback={<Skeleton className="h-40 w-full max-w-md" />}>
        <RequireSession path="/orders">
          {() => (
            <>
              <Package aria-hidden="true" className="size-10 text-sage" strokeWidth={1.5} />
              <h1 className="text-3xl">No orders yet</h1>
              <p className="max-w-sm text-text-muted">Your orders will show up here once you place one.</p>
              <Link href="/products" className={buttonStyles({ className: "mt-2" })}>
                Start shopping
              </Link>
            </>
          )}
        </RequireSession>
      </Suspense>
    </Container>
  );
}
