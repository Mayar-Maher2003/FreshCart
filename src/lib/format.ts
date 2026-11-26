const egp = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 1299 -> "1,299 EGP" */
export function formatPrice(value: number) {
  return `${egp.format(value)} EGP`;
}

/** Whole-number discount, e.g. 499 -> 349 gives 30 */
export function discountPercent(price: number, salePrice: number) {
  return Math.round(((price - salePrice) / price) * 100);
}
