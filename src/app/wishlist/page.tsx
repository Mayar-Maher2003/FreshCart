import type { Metadata } from "next";
import WishlistView from "@/components/cart/WishlistView";
import Container from "@/components/ui/Container";
import PageTransition from "@/components/motion/PageTransition";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <PageTransition>
      <Container className="py-8">
        <h1 className="mb-6 text-3xl md:text-4xl">Wishlist</h1>
        <WishlistView />
      </Container>
    </PageTransition>
  );
}
