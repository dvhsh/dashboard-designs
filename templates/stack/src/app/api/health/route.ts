/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/health: liveness for the container health check. No upstream calls; /api/ready checks dependencies.
 * @whererun [SERVER]
 */

/** The process is serving. Route handlers are dynamic by default under cacheComponents. */
export const GET = (): Response =>
  Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
