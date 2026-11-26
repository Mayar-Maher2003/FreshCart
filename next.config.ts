import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  async redirects() {
    return [
      // Offers are a filter on the products page now.
      { source: "/offers", destination: "/products?offers=true", permanent: false },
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
