import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getSession } from "@/lib/session";

/**
 * Server-side guard for account pages. The proxy only checks that the cookie
 * exists; this verifies the token with the API.
 */
export default async function RequireSession({
  path,
  children,
}: {
  path: string;
  children: (name: string) => ReactNode;
}) {
  const session = await getSession();
  if (typeof session !== "object") redirect(`/login?redirect=${encodeURIComponent(path)}`);
  return <>{children(session.name)}</>;
}
