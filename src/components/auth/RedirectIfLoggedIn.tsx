import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getSession } from "@/lib/session";
import { safeRedirect } from "@/lib/validation";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * /login and /signup: someone already logged in (token verified, not just a
 * cookie) goes straight to ?redirect= or home. Render inside <Suspense>.
 */
export default async function RedirectIfLoggedIn({
  searchParams,
  children,
}: {
  searchParams: SearchParams;
  children: ReactNode;
}) {
  const session = await getSession();
  if (typeof session === "object") {
    const target = (await searchParams).redirect;
    redirect(safeRedirect(Array.isArray(target) ? target[0] : target));
  }
  return <>{children}</>;
}
