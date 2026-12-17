/**
 * @file manifest.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The web app manifest at /manifest.webmanifest: standalone, scoped to the whole origin.
 * @whererun [SERVER]
 */

import type { MetadataRoute } from "next";
import { PWA_APP } from "@/constants/pwa";

/** Next serves this as /manifest.webmanifest. */
const manifest = (): MetadataRoute.Manifest => ({
  id: "/",
  name: PWA_APP.name,
  short_name: PWA_APP.shortName,
  description: PWA_APP.description,
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: PWA_APP.color,
  theme_color: PWA_APP.color,
  icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
});

export default manifest;
