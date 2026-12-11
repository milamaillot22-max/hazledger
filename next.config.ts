import type { NextConfig } from "next";

/** Sent on every response. A full Content-Security-Policy is not set yet (inline JSON-LD and analytics need nonces first). */
const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No page is meant to be framed: blocks clickjacking on the dashboard's buttons.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The scanner takes photos through the file picker; nothing uses the microphone or location.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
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
