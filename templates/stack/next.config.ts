/**
 * @file next.config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Next.js config: standalone output for the Docker image, typed routes, Cache Components, AVIF/WebP images, and the security headers on every path.
 * @whererun [SERVER]
 */

import type { NextConfig } from "next";
import { securityHeaders } from "./src/constants/security-headers";

const dev = process.env.NODE_ENV === "development";

/** Stamps the service worker; Coolify passes the commit as SOURCE_COMMIT. */
const buildVersion = process.env.SOURCE_COMMIT || Date.now().toString(36);

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  env: { BUILD_VERSION: buildVersion },
  typedRoutes: true,
  cacheComponents: true,
  // AVIF first, WebP next; next/image serves each at the width `sizes` asks for.
  images: { formats: ["image/avif", "image/webp"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => [{ source: "/:path*", headers: securityHeaders(dev) }],
};

export default nextConfig;
