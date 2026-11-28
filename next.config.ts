import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // One canonical host: send www traffic to the apex domain (Search Console
  // was reporting www URLs separately).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.gethazledger.com" }],
        destination: "https://gethazledger.com/:path*",
        permanent: true,
      },
    ];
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
