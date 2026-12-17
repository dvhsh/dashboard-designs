/**
 * @file service-worker.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The service worker script. It caches Next's hashed build files and serves an offline page when a navigation fails. Pages, API and auth responses are never cached, so nothing signed in goes stale.
 * @whererun [SHARED]
 */

import type { PwaApp } from "@/constants/pwa";

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

/**
 * A self-contained offline page with a retry button. It lives inside the service worker because
 * it must render with no network and no cached HTML.
 * @param app The app's name and colours.
 */
export const offlineHtml = (app: PwaApp): string => {
  const name = escapeHtml(app.name);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · ${name}</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:${escapeHtml(app.color)};color:${escapeHtml(app.textColor)};font:16px/1.5 system-ui,sans-serif;padding:16px;text-align:center}button{font:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:8px;min-height:44px;padding:0 16px;cursor:pointer}</style></head><body><main><h1>You're offline</h1><p>${name} needs a connection for this page.</p><button type="button" onclick="location.reload()">Try again</button></main></body></html>`;
};

/**
 * The service worker's JavaScript. A new version drops every older cache on activation.
 * @param app The app, for the offline page.
 * @param version Changes on every deploy (a commit SHA).
 */
export const serviceWorkerScript = (
  app: PwaApp,
  version: string,
): string => `// ${app.name.replace(/\s+/g, " ")} service worker.
const VERSION = ${JSON.stringify(version)};
const STATIC = "static-" + VERSION;
const PAGES = "offline-" + VERSION;
const OFFLINE = "/__offline";
const PAGE = ${JSON.stringify(offlineHtml(app))};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.put(OFFLINE, new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } }))),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== STATIC && key !== PAGES) await caches.delete(key);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return (await event.preloadResponse) || (await fetch(request));
        } catch {
          return (await caches.match(OFFLINE)) || Response.error();
        }
      })(),
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      }),
    );
  }
});
`;
