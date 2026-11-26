import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import Container from "@/components/ui/Container";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <Container className="py-8">
      <h1 className="mb-6 text-3xl md:text-4xl">Your cart</h1>
      <CartView />
    </Container>
  );
}
