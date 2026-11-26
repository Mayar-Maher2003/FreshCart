import { getSession } from "@/lib/session";
import SessionSync from "./SessionSync";

/**
 * Verifies the session cookie on the server (once per request) and hands the
 * result to the client store. The token itself never leaves the server.
 */
export default async function SessionBridge() {
  const session = await getSession();
  return (
    <SessionSync name={typeof session === "object" ? session.name : null} invalid={session === "invalid"} />
  );
}
