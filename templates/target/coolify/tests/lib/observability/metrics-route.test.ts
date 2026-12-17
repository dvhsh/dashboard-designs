/**
 * @file metrics-route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description /api/metrics: key only, metrics:read, Prometheus content type.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { RouteDeps } from "@/lib/http/define-route";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";
import { metricsRoute } from "@/lib/observability/metrics-route";

const APP = "http://localhost:3000";

const deps = (actor: Actor | null = null) => {
  const limiter = createRateLimiter({ kv: memoryKv() });
  const d: RouteDeps = {
    appUrl: APP,
    actor: async () => actor,
    limiter: () => limiter,
    report: () => {},
    metrics: { recordRequest: () => {} },
  };
  return { d };
};

describe("metricsRoute", () => {
  const get = () => new Request(`${APP}/api/metrics`);
  const key = (permissions: Record<string, string[]>): Actor => ({
    kind: "apiKey",
    id: "k1",
    userId: "u1",
    role: "admin",
    permissions,
  });

  test("no key is 401", async () => {
    expect((await metricsRoute(deps().d)(get())).status).toBe(401);
  });

  test("a signed-in admin without a key is 401: metrics are for scrapers", async () => {
    const admin: Actor = { kind: "user", id: "u1", role: "admin" };
    expect((await metricsRoute(deps(admin).d)(get())).status).toBe(401);
  });

  test("a key without metrics:read is 403", async () => {
    expect(
      (await metricsRoute(deps(key({ audit: ["read"] })).d)(get())).status,
    ).toBe(403);
  });

  test("a key with metrics:read gets Prometheus text", async () => {
    const res = await metricsRoute(
      deps(key({ metrics: ["read"] })).d,
      () => "up 1\n",
    )(get());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(
      "text/plain; version=0.0.4; charset=utf-8",
    );
    expect(await res.text()).toBe("up 1\n");
  });
});
