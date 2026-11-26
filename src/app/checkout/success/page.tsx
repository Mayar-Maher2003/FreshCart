import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CircleCheck, Clock } from "lucide-react";
import CartRefresh from "@/components/checkout/CartRefresh";
import PageTransition from "@/components/motion/PageTransition";
import { buttonStyles } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import { formatPrice } from "@/lib/format";
import { addressLine, paymentLabel } from "@/lib/orderFormat";
import { getMyOrders } from "@/lib/orders";
import { requireUser } from "@/lib/session";
import type { Order } from "@/lib/types";

export const metadata: Metadata = { title: "Order confirmed" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A card order counts as "this one" if it was created in the last 30 minutes. */
const RECENT_MS = 30 * 60 * 1000;

/**
 * Cash: the order number is in the URL. Card: Stripe returns to /allorders
 * (-> here) without a number, and the order is created when the payment is
 * confirmed, so look for the newest recent card order, retrying briefly.
 */
async function findOrder(userId: string, orderNumber: number | null, card: boolean): Promise<Order | null> {
  const attempts = card ? 5 : 2;
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await wait(1500);
    const orders = await getMyOrders(userId).catch((): Order[] => []);
    const match = orderNumber
      ? orders.find((o) => o.id === orderNumber)
      : orders.find((o) => o.paymentMethodType === "card" && Date.now() - Date.parse(o.createdAt) < RECENT_MS);
    if (match) return match;
  }
  return null;
}

function Actions() {
  return (
    <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
      <Link href="/orders" className={buttonStyles({ size: "lg" })}>
        View my orders
      </Link>
      <Link href="/products" className={buttonStyles({ variant: "outline", size: "lg" })}>
        Continue shopping
      </Link>
    </div>
  );
}

function Confirmation({ order, name }: { order: Order; name: string }) {
  const rows = [
    { label: "Order number", value: `#${order.id}` },
    { label: "Payment", value: paymentLabel(order) },
    { label: "Delivery address", value: addressLine(order) || "—" },
    { label: "Total", value: formatPrice(order.totalOrderPrice) },
  ];
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-sage-light text-primary">
        <CircleCheck aria-hidden="true" className="size-8" strokeWidth={1.75} />
      </span>
      <h1 className="text-3xl md:text-4xl">Thank you, {name.split(" ")[0]}!</h1>
      <p className="text-text-muted">
        {order.paymentMethodType === "cash"
          ? "Your order is placed. You'll pay when it arrives."
          : "Your payment went through and your order is placed."}
      </p>

      <Card className="mt-4 w-full max-w-md p-5 text-left sm:p-6">
        <dl className="flex flex-col divide-y divide-border text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-6 py-3 first:pt-0 last:pb-0">
              <dt className="shrink-0 text-text-muted">{row.label}</dt>
              <dd className="text-right font-medium text-text">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Actions />
    </div>
  );
}

function StillConfirming({ card }: { card: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-sage-light text-primary">
        <Clock aria-hidden="true" className="size-8" strokeWidth={1.75} />
      </span>
      <h1 className="text-3xl">{card ? "We're confirming your payment" : "We're getting your order ready"}</h1>
      <p className="max-w-md text-text-muted">
        This can take a minute. Your order will appear in My orders as soon as it&apos;s confirmed.
      </p>
      <Actions />
    </div>
  );
}

async function SuccessContent({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/checkout/success");
  await connection(); // the "recent order" check below reads the current time
  const params = await searchParams;
  const number = Number(first(params.order));
  const card = first(params.method) === "card";

  const order = await findOrder(user.id, Number.isInteger(number) && number > 0 ? number : null, card);
  return (
    <>
      <CartRefresh />
      {order ? <Confirmation order={order} name={user.name} /> : <StillConfirming card={card} />}
    </>
  );
}

function SuccessSkeleton() {
  return (
    <div className="flex flex-col items-center gap-3" aria-busy="true">
      <Skeleton className="size-16 rounded-full" />
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-4 w-72" />
      <Skeleton className="mt-4 h-48 w-full max-w-md rounded-lg" />
    </div>
  );
}

export default function CheckoutSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <PageTransition>
      <Container className="py-12 md:py-16">
        <Suspense fallback={<SuccessSkeleton />}>
          <SuccessContent searchParams={searchParams} />
        </Suspense>
      </Container>
    </PageTransition>
  );
}
