import Link from "next/link";
import { PackageX } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export default function ProductNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <PackageX aria-hidden="true" className="size-12 text-sage" strokeWidth={1.5} />
      <h1 className="text-3xl">This product isn&apos;t available</h1>
      <p className="text-text-muted">It may have been removed, or the link is wrong.</p>
      <Link href="/products" className={buttonStyles({ className: "mt-2" })}>
        Browse products
      </Link>
    </div>
  );
}
