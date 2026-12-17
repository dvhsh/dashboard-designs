/**
 * @file routes.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Handlers for /api/client-error, /api/vitals, /api/ready and /api/metrics. Route files only call these.
 * @whererun [SERVER]
 */

import { getDb } from "@/lib/db";
import { defineRoute, type RouteDeps } from "@/lib/http/define-route";
import { getKv } from "@/lib/kv";
import { metrics } from "@/lib/observability/metrics";
import { reportError } from "@/lib/observability/report-error";
import { clientErrorSchema, vitalsSchema } from "@/lib/observability/schemas";

/** Largest browser report accepted. */
const MAX_INGEST_BYTES = 16 * 1024;

/**
 * POST /api/client-error: browser crash reports. Public, so crashes on the sign-in page are
 * seen too. Browser text is untrusted: it is logged at warn through the request logger, not
 * reportError, so anyone on the internet cannot inflate the server's errors_total.
 * @param deps defineRoute overrides for tests.
 */
export const clientErrorRoute = (deps?: RouteDeps) =>
  defineRoute(
    {
      auth: "public",
      name: "client-error",
      body: clientErrorSchema,
      maxBytes: MAX_INGEST_BYTES,
      limit: { scope: "client-error", limit: 20, windowSeconds: 60 },
    },
    async ({ body, log }) => {
      log.warn({ source: "browser", digest: body.digest, pathname: body.pathname }, body.message);
      return { ok: true };
    },
    deps,
  );

/**
 * POST /api/vitals: a batch of Core Web Vitals for one path. One log line per batch; nothing
 * is stored.
 * @param deps defineRoute overrides for tests.
 */
export const vitalsRoute = (deps?: RouteDeps) =>
  defineRoute(
    {
      auth: "public",
      name: "vitals",
      body: vitalsSchema,
      maxBytes: MAX_INGEST_BYTES,
      limit: { scope: "vitals", limit: 60, windowSeconds: 60 },
    },
    async ({ body, log }) => {
      log.info({ pathname: body.pathname, vitals: body.vitals }, "web vitals");
      return new Response(null, { status: 204 });
    },
    deps,
  );

/** A readiness check: resolves when the dependency answers. */
export type Probes = Record<string, () => Promise<void>>;

const defaultProbes: Probes = {
  db: async () => (await getDb()).ping(),
  kv: () => getKv().ping(),
};

/**
 * GET /api/ready: 200 `{ db: "ok", ... }` when every dependency answers, else 503
 * `{ ready: false }`. The body never says what is down; the log does, once per probe each
 * time it goes down, so a polling load balancer cannot flood it.
 * Point a load balancer here; keep the container health check on /api/health.
 * @param deps defineRoute overrides for tests.
 * @param probes Checks by name.
 */
export const readyRoute = (deps?: RouteDeps, probes: Probes = defaultProbes) => {
  const down = new Set<string>();
  return defineRoute(
    {
      auth: "public",
      name: "ready",
      limit: { scope: "ready", limit: 120, windowSeconds: 60 },
    },
    async () => {
      const report = deps?.report ?? reportError;
      const results = await Promise.all(
        Object.entries(probes).map(async ([probe, check]) => {
          try {
            await check();
            down.delete(probe);
            return [probe, "ok"] as const;
          } catch (error) {
            if (!down.has(probe)) report("warn", error, { kind: "ready", probe });
            down.add(probe);
            return [probe, "down"] as const;
          }
        }),
      );
      return results.every(([, state]) => state === "ok")
        ? Response.json(Object.fromEntries(results))
        : Response.json({ ready: false }, { status: 503 });
    },
    deps,
  );
};

/**
 * GET /api/metrics: Prometheus text for scrapers. API keys only, with `metrics:read`.
 * Counts are per process: scrape every instance.
 * @param deps defineRoute overrides for tests.
 * @param render The exposition text.
 */
export const metricsRoute = (deps?: RouteDeps, render: () => string = metrics.render) =>
  defineRoute(
    { auth: "key", name: "metrics", permission: "metrics:read" },
    async () =>
      new Response(render(), {
        headers: { "content-type": "text/plain; version=0.0.4; charset=utf-8" },
      }),
    deps,
  );
