"use client";

import { Search } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Input from "@/components/ui/Input";

function SearchInput({ keyword = "" }: { keyword?: string }) {
  return (
    <Input
      // Re-mount when the keyword changes so the box follows the URL.
      key={keyword}
      type="search"
      name="keyword"
      label="Search products"
      hideLabel
      defaultValue={keyword}
      placeholder="Search for products"
      icon={<Search />}
      className="h-10 rounded-full bg-background text-sm"
    />
  );
}

/** Shows the current ?keyword= while on /products. */
function CurrentSearchInput() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const keyword = pathname === "/products" ? (searchParams.get("keyword") ?? "") : "";
  return <SearchInput keyword={keyword} />;
}

/** Plain GET form: works without JavaScript. Results page: /products?keyword=... */
export default function SearchForm({ className }: { className?: string }) {
  return (
    <form role="search" action="/products" className={className}>
      {/* useSearchParams can suspend with cacheComponents */}
      <Suspense fallback={<SearchInput />}>
        <CurrentSearchInput />
      </Suspense>
    </form>
  );
}
