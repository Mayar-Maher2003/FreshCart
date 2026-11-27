"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Package, User } from "lucide-react";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { cn, focusRing, overHeroIcon } from "@/lib/cn";
import { logOut, useSession } from "@/lib/store";

const iconButton = cn(
  "relative flex rounded-full p-2.5 text-text transition-ui hover:bg-sage-light hover:text-primary",
  overHeroIcon,
  focusRing,
);
/** Pages that need an account (keep in sync with src/proxy.ts). */
export const PROTECTED_PATHS = /^\/(checkout|orders|account)(\/|$)/;

/** Guest: link to /login (coming back here afterwards). */
function LoginLink({ redirect }: { redirect?: string }) {
  const href = redirect && redirect !== "/" ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login";
  return (
    <Link href={href} className={iconButton}>
      <User aria-hidden="true" className="size-5.5" />
      <span className="sr-only">Log in</span>
    </Link>
  );
}

function CurrentLoginLink() {
  return <LoginLink redirect={usePathname()} />;
}

/** Logged in: small menu with greeting, orders and log out. */
function UserMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onLogOut = async () => {
    setOpen(false);
    await logOut();
    if (PROTECTED_PATHS.test(window.location.pathname)) router.replace("/");
    router.refresh();
  };

  const item = cn(
    "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm text-text transition-ui hover:bg-sage-light hover:text-primary",
    focusRing,
  );

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        className={cn(iconButton, "items-center gap-2 lg:px-3", open && "bg-sage-light text-primary over-hero:bg-surface/15")}
      >
        <User aria-hidden="true" className="size-5.5" />
        {/* Laptop+: show who's logged in so the menu (with Log out) is easy to find */}
        <span className="hidden max-w-28 truncate text-sm font-medium lg:inline">Hi, {name.split(" ")[0]}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("hidden size-4 transition-transform lg:block", open && "rotate-180")}
        />
        <span className="sr-only">Account menu</span>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-2 w-56 animate-toast-in rounded-lg border border-border bg-surface p-2 shadow-lg"
        >
          <p className="truncate px-3 pb-2 pt-1 font-heading text-base font-semibold text-text">Hi, {name.split(" ")[0]}</p>
          <div className="border-t border-border pt-2">
            <Link href="/orders" onClick={() => setOpen(false)} className={item}>
              <Package aria-hidden="true" className="size-4.5" />
              My orders
            </Link>
            <button type="button" onClick={onLogOut} className={item}>
              <LogOut aria-hidden="true" className="size-4.5" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AccountMenu() {
  const session = useSession();
  if (session.status === "user") return <UserMenu name={session.name} />;
  // usePathname can suspend with cacheComponents.
  return (
    <Suspense fallback={<LoginLink />}>
      <CurrentLoginLink />
    </Suspense>
  );
}
