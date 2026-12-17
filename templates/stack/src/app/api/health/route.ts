/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/health: liveness for the container health check. No upstream calls; /api/ready checks dependencies.
 * @whererun [SERVER]
 */

/** Never cached: the probe must reflect the live process. */
export const dynamic = "force-dynamic";

/** The process is serving. */
export const GET = (): Response =>
  Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
