import type { NextConfig } from "next";
import { SHOW_DISCOUNTS } from "./src/lib/config";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  async redirects() {
    return [
      // Offers are a filter on the products page (hidden while SHOW_DISCOUNTS is off).
      { source: "/offers", destination: SHOW_DISCOUNTS ? "/products?offers=true" : "/products", permanent: false },
      // Stripe returns to `${url}/allorders` after a card payment (fixed by the API).
      { source: "/allorders", destination: "/checkout/success?method=card", permanent: false },
    ];
  },
  images: {
    // Product, category and brand images come from the API host.
    remotePatterns: [{ protocol: "https", hostname: "ecommerce.routemisr.com" }],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
