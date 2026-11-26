"use client";

import { useEffect } from "react";
import { refreshCartData, useSession } from "@/lib/store";

/**
 * After an order the API empties the cart: reload it so the header counter
 * shows 0 (also after returning from the card payment page).
 */
export default function CartRefresh() {
  const session = useSession();
  useEffect(() => {
    if (session.status === "user") void refreshCartData().catch(() => {});
  }, [session.status]);
  return null;
}
