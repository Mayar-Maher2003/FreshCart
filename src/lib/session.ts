// Server-side session helpers. The API token lives ONLY in an httpOnly cookie;
// client JS never sees it. Import from Server Components / Server Actions only.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { apiRequest, ApiError } from "./api";

export const TOKEN_COOKIE = "freshcart_token";

export type SessionUser = { id: string; name: string };

/** Seconds until the JWT expires (defaults to 7 days if it can't be read). */
function maxAgeFromToken(token: string) {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    if (typeof payload.exp === "number") return Math.max(0, payload.exp - Math.floor(Date.now() / 1000));
  } catch {
    // fall through
  }
  return 60 * 60 * 24 * 7;
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeFromToken(token),
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(TOKEN_COOKIE);
}

export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

/**
 * Who's logged in, checked with the API once per request.
 * "none": no cookie · "invalid": cookie present but rejected · user: valid.
 */
export const getSession = cache(async (): Promise<SessionUser | "none" | "invalid"> => {
  const token = await getToken();
  if (!token) return "none";
  try {
    const res = await apiRequest<{ decoded: { id: string; name: string } }>("/auth/verifyToken", { token });
    return { id: res.decoded.id, name: res.decoded.name };
  } catch (error) {
    // Only a real rejection logs you out; a network blip shouldn't.
    if (error instanceof ApiError && error.status === 401) return "invalid";
    const name = nameFromToken(token);
    return name ? { id: "", name } : "invalid";
  }
});

/** Read the name from the JWT payload (no verification; display only). */
function nameFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.name === "string" ? payload.name : null;
  } catch {
    return null;
  }
}

/**
 * The verified user for an account page, or a redirect to /login?redirect=path.
 * `id` is "" when the API couldn't be reached (verifyToken failed for a network reason).
 */
export async function requireUser(path: string): Promise<SessionUser> {
  const session = await getSession();
  if (typeof session !== "object") redirect(`/login?redirect=${encodeURIComponent(path)}`);
  return session;
}

/** Token for an authenticated call, or a 401 ApiError. */
export async function requireToken(): Promise<string> {
  const token = await getToken();
  if (!token) throw new ApiError("Please log in again.", 401);
  return token;
}
