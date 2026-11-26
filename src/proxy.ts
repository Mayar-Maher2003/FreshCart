import { NextResponse, type NextRequest } from "next/server";

// Pages that need an account. Logged-out visitors go to /login and come back
// afterwards. This is a fast cookie check; the pages verify the token too.
export function proxy(request: NextRequest) {
  if (request.cookies.has("freshcart_token")) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const login = new URL("/login", request.url);
  login.searchParams.set("redirect", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/checkout/:path*", "/orders/:path*", "/account/:path*"],
};
