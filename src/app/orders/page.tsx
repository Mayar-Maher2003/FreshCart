import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Package } from "lucide-react";
import PageTransition from "@/components/motion/PageTransition";
import Reveal from "@/components/motion/Reveal";
import OrderCard from "@/components/orders/OrderCard";
import { buttonStyles } from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import { getMyOrders } from "@/lib/orders";
import { requireUser } from "@/lib/session";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "My orders" };

function EmptyOrders() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-16 text-center">
      <Package aria-hidden="true" className="size-10 text-sage" strokeWidth={1.5} />
      <h2 className="text-xl">No orders yet</h2>
      <p className="text-sm text-text-muted">Your orders will show up here once you place one.</p>
      <Link href="/products" className={buttonStyles({ className: "mt-2" })}>
        Start shopping
      </Link>
    </div>
  );
}

function LoadError() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-16 text-center">
      <h2 className="text-xl">We couldn&apos;t load your orders</h2>
      <p className="text-sm text-text-muted">Please check your connection and try again.</p>
      <a href="/orders" className="mt-2 text-sm font-medium text-primary underline underline-offset-4">
        Try again
      </a>
    </div>
  );
}

/** Uses the verified session id only: the API's orders-by-user endpoint is public. */
async function OrdersList() {
  const user = await requireUser("/orders");
  let orders: Order[];
  try {
    orders = await getMyOrders(user.id);
  } catch {
    return <LoadError />;
  }
  if (orders.length === 0) return <EmptyOrders />;

  return (
    <Reveal as="ul" stagger className="flex flex-col gap-4">
      {orders.map((order) => (
        <li key={order._id}>
          <OrderCard order={order} />
        </li>
      ))}
    </Reveal>
  );
}

function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-32 rounded-lg" />
      ))}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <PageTransition>
      <Container className="py-8">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-6 text-3xl md:text-4xl">My orders</h1>
          <Suspense fallback={<OrdersSkeleton />}>
            <OrdersList />
          </Suspense>
        </div>
      </Container>
    </PageTransition>
  );
}
