/**
 * @file metrics-route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/metrics handler: Prometheus text for API keys with metrics:read. Coolify target only.
 * @whererun [SERVER]
 */

import { defineRoute, type RouteDeps } from "@/lib/http/define-route";
import { metrics } from "@/lib/observability/metrics";

/**
 * GET /api/metrics: Prometheus text for scrapers. API keys only, with `metrics:read`.
 * Counts are per process: scrape every instance.
 * @param deps defineRoute overrides for tests.
 * @param render The exposition text.
 */
export const metricsRoute = (
  deps?: RouteDeps,
  render: () => string = metrics.render,
) =>
  defineRoute(
    { auth: "key", name: "metrics", permission: "metrics:read" },
    async () =>
      new Response(render(), {
        headers: { "content-type": "text/plain; version=0.0.4; charset=utf-8" },
      }),
    deps,
  );
