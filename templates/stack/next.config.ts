/**
 * @file next.config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Next.js config: standalone output for the Docker image, typed routes, Cache Components, AVIF/WebP images, the security headers on every path, and MDX help pages with Shiki highlighting at build time.
 * @whererun [SERVER]
 */

import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { securityHeaders } from "./src/constants/security-headers";

const dev = process.env.NODE_ENV === "development";

/** Stamps the service worker; Coolify passes the commit as SOURCE_COMMIT. */
const buildVersion = process.env.SOURCE_COMMIT || Date.now().toString(36);

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  pageExtensions: ["ts", "tsx", "mdx"],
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

/**
 * Help pages compile here. Turbopack takes plugins only as names with JSON options, so the themes
 * are names and `defaultColor: false` emits `--shiki-light`/`--shiki-dark` for theme.css to pick. A fence with no language or an unlisted one
 * renders as plain text; `language-<id>` on the code names the CodeBlock label.
 */
const withMDX = createMDX({
  options: {
    rehypePlugins: [
      [
        "@shikijs/rehype",
        {
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
          addLanguageClass: true,
          defaultLanguage: "text",
          fallbackLanguage: "text",
          // github-dark comments are 3.05:1 on its background; this gray is 5.3:1 (WCAG 1.4.3).
          colorReplacements: { "github-dark": { "#6a737d": "#959da5" } },
          langs: ["ts", "tsx", "js", "json", "bash", "css", "sql", "diff", "md"],
        },
      ],
    ],
  },
});

export default withMDX(nextConfig);
