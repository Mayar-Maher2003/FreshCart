"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRight, Search } from "lucide-react";
import Price from "@/components/Price";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";
import { loadSearchIndex } from "@/lib/actions";
import { cn, focusRing } from "@/lib/cn";
import { normalizeTerm, searchItems, type SearchItem } from "@/lib/search";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;
const MAX_RESULTS = 6;
const INDEX_TTL_MS = 5 * 60 * 1000; // same freshness as the cached product list

/* ----------- The catalog as search rows: loaded once, kept in memory ----------- */

let index: SearchItem[] | null = null;
let indexLoadedAt = 0;
let indexRequest: Promise<SearchItem[]> | null = null;

function getIndex(): Promise<SearchItem[]> {
  if (index && performance.now() - indexLoadedAt < INDEX_TTL_MS) return Promise.resolve(index);
  indexRequest ??= loadSearchIndex()
    .then((items) => {
      index = items;
      indexLoadedAt = performance.now();
      return items;
    })
    .finally(() => {
      indexRequest = null;
    });
  return indexRequest;
}

const resultsHref = (term: string) => (term ? `/products?keyword=${encodeURIComponent(term)}` : "/products");

/** The product name with the typed part in bold green. */
function Highlight({ text, term }: { text: string; term: string }) {
  const at = text.toLowerCase().indexOf(term);
  if (!term || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-semibold text-primary">{text.slice(at, at + term.length)}</mark>
      {text.slice(at + term.length)}
    </>
  );
}

const option = "flex items-center gap-3 rounded-md px-2 py-2 transition-ui hover:bg-sage-light aria-selected:bg-sage-light";

function SearchBox({ keyword = "" }: { keyword?: string }) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const optionId = (i: number) => `${listId}-option-${i}`;

  const [value, setValue] = useState(keyword);
  const [query, setQuery] = useState(""); // debounced
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  const term = normalizeTerm(query);
  const results = useMemo(() => (items && term.length >= MIN_CHARS ? searchItems(items, term, MAX_RESULTS) : []), [items, term]);
  const loading = !items && !failed;
  const visible = open && term.length >= MIN_CHARS;
  // Options: the products, then "See all results".
  const count = results.length ? results.length + 1 : 0;

  const loadIndex = () => {
    getIndex()
      .then((list) => {
        setItems(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  };

  // Debounce typing; the catalog is usually loaded already (on focus), so results are instant.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(value);
      setActive(-1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  // Click or tap outside closes it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keep the highlighted option in view.
  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const go = (href: string) => {
    close();
    router.push(href);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    // Without JS the form still works: a plain GET to /products?keyword=...
    e.preventDefault();
    go(resultsHref(value.trim()));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (!visible) return; // let the browser clear the field
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!count) return;
      e.preventDefault();
      setOpen(true);
      // Wraps around: past the last option goes back to the first, and the other way.
      if (e.key === "ArrowDown") setActive((i) => (i + 1) % count);
      else setActive((i) => (i <= 0 ? count - 1 : i - 1));
      return;
    }
    if (e.key === "Enter" && visible && active >= 0 && active < count) {
      e.preventDefault();
      go(active < results.length ? `/products/${results[active].id}` : resultsHref(value.trim()));
    }
  };

  return (
    <form role="search" action="/products" onSubmit={onSubmit} className="contents">
      <div
        ref={wrapperRef}
        className="relative"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) close();
        }}
      >
        <Input
          type="search"
          name="keyword"
          label="Search products"
          hideLabel
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(normalizeTerm(e.target.value).length >= MIN_CHARS);
          }}
          onFocus={() => {
            loadIndex();
            if (normalizeTerm(value).length >= MIN_CHARS) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={visible}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={visible && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          placeholder="Search for products"
          icon={<Search className="over-hero:text-background" />}
          className={cn(
            "h-10 rounded-full bg-background text-sm",
            // Over the home hero: a glass field with ivory text.
            "over-hero:border-surface/30 over-hero:bg-surface/15 over-hero:text-background over-hero:backdrop-blur-md over-hero:placeholder:text-background",
          )}
        />

        <p className="sr-only" aria-live="polite">
          {visible && !loading
            ? results.length
              ? `${results.length} ${results.length === 1 ? "product" : "products"} found`
              : "No products found"
            : ""}
        </p>

        {/* Stays mounted so it can fade out; hidden (and out of the tab order) when closed. */}
        <div
          data-lenis-prevent
          className={cn(
            "absolute inset-x-0 top-full z-50 mt-2 max-h-[min(70vh,32rem)] overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface p-2 shadow-lg",
            "transition-[opacity,translate,visibility] duration-(--duration-base) ease-out",
            visible ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
          )}
        >
          {loading ? (
            <div className="flex items-center gap-2.5 px-2 py-3 text-sm text-text-muted">
              <Spinner className="text-primary" />
              Searching…
            </div>
          ) : failed ? (
            <p className="px-2 py-3 text-sm text-text-muted">
              Instant results aren&apos;t available right now. Press Enter to search.
            </p>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center gap-1 px-2 py-5 text-center text-sm">
              <p className="font-medium text-text">No products found</p>
              <p className="text-text-muted">
                Try another word, or{" "}
                <Link
                  href="/categories"
                  onClick={close}
                  className={cn("rounded-sm font-medium text-primary underline-offset-4 hover:underline", focusRing)}
                >
                  browse categories
                </Link>
                .
              </p>
            </div>
          ) : null}

          <div id={listId} role="listbox" aria-label="Search suggestions" className="flex flex-col">
            {!loading &&
              results.map((item, i) => (
                <Link
                  key={item.id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={active === i}
                  tabIndex={-1}
                  href={`/products/${item.id}`}
                  onClick={close}
                  onPointerMove={() => setActive(i)}
                  className={option}
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-background">
                    <Image src={item.image} alt="" fill sizes="48px" className="object-contain p-1 mix-blend-multiply" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text">
                      <Highlight text={item.title} term={term} />
                    </span>
                    {item.category && <span className="block truncate text-xs text-text-muted">{item.category}</span>}
                  </span>
                  <Price price={item.price} priceAfterDiscount={item.priceAfterDiscount} className="shrink-0 [&_*]:text-sm" />
                </Link>
              ))}
            {!loading && results.length > 0 && (
              <Link
                id={optionId(results.length)}
                role="option"
                aria-selected={active === results.length}
                tabIndex={-1}
                href={resultsHref(value.trim())}
                onClick={close}
                onPointerMove={() => setActive(results.length)}
                className={cn(option, "mt-1 justify-between border-t border-border pt-3 text-sm font-medium text-primary")}
              >
                <span className="truncate">See all results for &ldquo;{value.trim()}&rdquo;</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

/** Shows the current ?keyword= while on /products. */
function CurrentSearchBox() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const keyword = pathname === "/products" ? (searchParams.get("keyword") ?? "") : "";
  // Re-mount when the keyword changes so the box follows the URL.
  return <SearchBox key={keyword} keyword={keyword} />;
}

/**
 * Header search with instant results (up to 6 products) under the box.
 * Enter or "See all results" opens /products?keyword=...
 */
export default function SearchForm({ className }: { className?: string }) {
  return (
    <div className={className}>
      {/* useSearchParams can suspend with cacheComponents */}
      <Suspense fallback={<SearchBox />}>
        <CurrentSearchBox />
      </Suspense>
    </div>
  );
}
