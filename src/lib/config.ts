// Store-wide switches. Plain constants, safe to import anywhere (server, client, proxy, next.config).

/**
 * Show sale prices (priceAfterDiscount): sale badges, crossed-out prices,
 * the Offers link and filter, the hero's offer slide.
 *
 * OFF because the API always charges the full `price` (cart v1 and v2,
 * cash and card orders all ignore priceAfterDiscount; verified Nov 2026).
 * Rule: the price a customer sees must equal what they pay. Turn this on
 * only with a backend that honours sale prices.
 */
export const SHOW_DISCOUNTS = false;
