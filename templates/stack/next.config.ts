/**
 * @file next.config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Next.js config: standalone output for the Docker image, Cache Components, and the security headers on every path.
 * @whererun [SERVER]
 */

import type { NextConfig } from "next";
import { securityHeaders } from "./src/constants/security-headers";

const dev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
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
