import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Most visitors are first-time (search, ads): inline Tailwind CSS to remove the
  // render-blocking stylesheet request and speed up FCP/LCP on mobile.
  experimental: { inlineCss: true, globalNotFound: true },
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
