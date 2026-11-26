"use client";

import { useEffect } from "react";
import { applySession } from "@/lib/store";

/**
 * Applies the server-verified session to the client store: switches the cart
 * to the account (merging guest items) or back to guest. An invalid or expired
 * token arrives as `invalid`, which logs out quietly.
 */
export default function SessionSync({ name, invalid }: { name: string | null; invalid: boolean }) {
  useEffect(() => {
    applySession(name ? { name } : null, invalid);
  }, [name, invalid]);
  return null;
}
