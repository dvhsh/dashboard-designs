/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /sw.js: the service worker, stamped with this build's version. Never held in the browser's HTTP cache, so a deploy reaches every visitor on their next load.
 * @whererun [SERVER]
 */

import { PWA_APP } from "@/constants/pwa";
import { serviceWorkerScript } from "@/lib/pwa/service-worker";

/** The script, prerendered at build. */
export const GET = (): Response =>
  new Response(serviceWorkerScript(PWA_APP, process.env.BUILD_VERSION ?? "dev"), {
    headers: {
      "content-type": "text/javascript; charset=utf-8",
      "cache-control": "no-cache, no-store, must-revalidate",
      "service-worker-allowed": "/",
    },
  });
