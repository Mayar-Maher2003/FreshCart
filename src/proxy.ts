import { NextResponse, type NextRequest } from "next/server";
import { SHOW_DISCOUNTS } from "@/lib/config";

const PROTECTED = /^\/(checkout|orders|account)(\/|$)/;

export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // Sale prices are hidden: /products?offers=true -> /products (other filters kept).
  if (pathname === "/products" && searchParams.has("offers")) {
    if (SHOW_DISCOUNTS) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.searchParams.delete("offers");
    return NextResponse.redirect(url);
  }

  // Pages that need an account. Logged-out visitors go to /login and come back
  // afterwards. This is a fast cookie check; the pages verify the token too.
  if (PROTECTED.test(pathname) && !request.cookies.has("freshcart_token")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/checkout/:path*",
    "/orders/:path*",
    "/account/:path*",
    { source: "/products", has: [{ type: "query", key: "offers" }] },
  ],
};
