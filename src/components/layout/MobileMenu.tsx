"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Heart, LogOut, Menu, Package, User, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn, focusRing, overHeroIcon } from "@/lib/cn";
import { logOut, useSession } from "@/lib/store";
import { getLenis } from "@/lib/motion";
import { PROTECTED_PATHS } from "./AccountMenu";
import NavLinks from "./NavLinks";

const iconButton = cn(
  "rounded-full p-2.5 text-text transition-ui hover:bg-sage-light hover:text-primary",
  focusRing,
);
const menuLink = cn(
  "flex items-center gap-3 rounded-md px-4 py-3 font-medium text-text transition-ui hover:bg-sage-light hover:text-primary",
  focusRing,
);

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  const session = useSession();
  const router = useRouter();

  const onLogOut = async () => {
    close();
    await logOut();
    if (PROTECTED_PATHS.test(window.location.pathname)) router.replace("/");
    router.refresh();
  };

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const menuButton = menuButtonRef.current;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    getLenis()?.stop();
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      getLenis()?.start();
      menuButton?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={menuButtonRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className={cn(iconButton, overHeroIcon, "lg:hidden")}
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>

      <div
        onClick={close}
        aria-hidden="true"
        className={cn(
          "fixed inset-0 z-50 bg-text/40 transition-opacity duration-(--duration-slow) ease-out lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <div
        id="mobile-menu"
        role="dialog"
        data-lenis-prevent
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-surface shadow-lg transition-[translate,opacity] duration-(--duration-slow) ease-[cubic-bezier(0.2,0.8,0.2,1)] lg:hidden",
          open ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0",
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="font-heading text-lg font-semibold text-text">Menu</span>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label="Close menu"
            className={iconButton}
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto p-2">
          <NavLinks variant="menu" onNavigate={close} />
        </nav>

        <div className="flex flex-col gap-1 border-t border-border p-2">
          <Link href="/wishlist" onClick={close} className={menuLink}>
            <Heart aria-hidden="true" className="size-5" /> Wishlist
          </Link>
          {session.status === "user" ? (
            <>
              <p className="px-4 pb-1 pt-2 text-sm text-text-muted">Hi, {session.name.split(" ")[0]}</p>
              <Link href="/orders" onClick={close} className={menuLink}>
                <Package aria-hidden="true" className="size-5" /> My orders
              </Link>
              <button type="button" onClick={onLogOut} className={menuLink}>
                <LogOut aria-hidden="true" className="size-5" /> Log out
              </button>
            </>
          ) : (
            <Link href="/login" onClick={close} className={menuLink}>
              <User aria-hidden="true" className="size-5" /> Log in
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
