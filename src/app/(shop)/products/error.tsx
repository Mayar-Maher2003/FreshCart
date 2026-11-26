"use client";

import Link from "next/link";
import Button, { buttonStyles } from "@/components/ui/Button";
import Container from "@/components/ui/Container";

export default function ProductsError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Container className="flex flex-col items-center gap-3 py-24 text-center">
      <h1 className="text-3xl">We couldn&apos;t load products</h1>
      <p className="max-w-sm text-text-muted">Please check your connection and try again.</p>
      <div className="mt-2 flex gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/" className={buttonStyles({ variant: "outline" })}>
          Back to home
        </Link>
      </div>
    </Container>
  );
}
