import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Static export for free Firebase Hosting (Spark). There is no Next.js server: the HMS API runs as a
// Supabase Edge Function (supabase/functions/api) and is called from the browser with the user's bearer token.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default withNextIntl(nextConfig);
