import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // This app lives inside the HMS repo, which has its own lockfile/React. Pin the root to this folder so the
  // build never mixes two React copies (cause of "useContext of null" while prerendering /_not-found).
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [{
      // Everything except the deliberately public, cacheable endpoints must never be cached.
      source: "/((?!api/public).*)",
      headers: [{ key: "Cache-Control", value: "no-store" }],
    }, {
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Content-Security-Policy", value: "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'" },
      ],
    }];
  },
};
export default nextConfig;
