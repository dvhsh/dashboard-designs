/**
 * @file define-route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description defineRoute: cross-site, auth modes, permission, rate limit, body, errors, no-store.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import type { Actor } from "@/lib/auth/actor";
import { AppError } from "@/lib/errors";
import { defineRoute, type RouteDeps } from "@/lib/http/define-route";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";

const APP = "http://localhost:3000";
const admin: Actor = { kind: "user", id: "u1", role: "admin" };
const key: Actor = {
  kind: "apiKey",
  id: "k1",
  userId: "u1",
  role: "admin",
  permissions: { audit: ["read"] },
};

const deps = (actor: Actor | null): RouteDeps => {
  const limiter = createRateLimiter({ kv: memoryKv() });
  return { appUrl: APP, actor: async () => actor, limiter: () => limiter };
};

const req = (method: string, init: RequestInit & { headers?: Record<string, string> } = {}) =>
  new Request(`${APP}/api/x`, { method, ...init });

const sameSite = { origin: APP, "sec-fetch-site": "same-origin" };

describe("defineRoute", () => {
  test("returns handler JSON with no-store", async () => {
    const route = defineRoute({ auth: "public" }, async () => ({ hi: 1 }), deps(null));
    const res = await route(req("GET"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ hi: 1 });
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  test("refuses a cross-site POST", async () => {
    const route = defineRoute({ auth: "public" }, async () => ({}), deps(null));
    const res = await route(
      req("POST", { headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" } }),
    );
    expect(res.status).toBe(403);
  });

  test("an API key request skips the cross-site check: it carries no cookie", async () => {
    const route = defineRoute({ auth: "key" }, async () => ({ ok: true }), deps(key));
    const res = await route(
      req("POST", { headers: { "x-api-key": "dk_x", "sec-fetch-site": "cross-site" } }),
    );
    expect(res.status).toBe(200);
  });

  test.each([
    ["user", key],
    ["key", admin],
    ["any", null],
  ] as const)("auth %s refuses the wrong caller with 401", async (mode, actor) => {
    const route = defineRoute({ auth: mode }, async () => ({}), deps(actor));
    expect((await route(req("GET"))).status).toBe(401);
  });

  test("an account that must set up TOTP is 403, even on a user route", async () => {
    const route = defineRoute(
      { auth: "user" },
      async () => ({ hi: 1 }),
      deps({ ...admin, needsTotp: true }),
    );
    expect((await route(req("GET"))).status).toBe(403);
  });

  test("a missing permission is 403", async () => {
    const plain: Actor = { kind: "user", id: "u2", role: "user" };
    const route = defineRoute(
      { auth: "user", permission: "audit:read" },
      async () => ({}),
      deps(plain),
    );
    expect((await route(req("GET"))).status).toBe(403);
  });

  test("the handler sees the actor and route params", async () => {
    const route = defineRoute(
      { auth: "any", permission: "audit:read" },
      async ({ actor, params }) => ({ id: actor?.id, params }),
      deps(key),
    );
    const res = await route(req("GET"), { params: Promise.resolve({ slug: "a" }) });
    expect(await res.json()).toEqual({ id: "k1", params: { slug: "a" } });
  });

  test("rate limits per actor with 429 and no-store", async () => {
    const route = defineRoute(
      { auth: "user", limit: { scope: "t", limit: 1, windowSeconds: 60 } },
      async () => ({}),
      deps(admin),
    );
    expect((await route(req("GET"))).status).toBe(200);
    const res = await route(req("GET"));
    expect(res.status).toBe(429);
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  test("validates the body and hands over parsed data", async () => {
    const route = defineRoute(
      { auth: "public", body: z.object({ n: z.number() }) },
      async ({ body }) => ({ twice: body.n * 2 }),
      deps(null),
    );
    const post = (body: string) =>
      route(req("POST", { body, headers: { ...sameSite, "content-type": "application/json" } }));
    expect(await (await post('{"n":2}')).json()).toEqual({ twice: 4 });
    expect((await post('{"n":"x"}')).status).toBe(400);
  });

  test("thrown AppErrors keep their status; other errors are a bare 500", async () => {
    const conflict = defineRoute(
      { auth: "public" },
      async () => {
        throw new AppError("CONFLICT");
      },
      deps(null),
    );
    expect((await conflict(req("GET"))).status).toBe(409);
    const boom = defineRoute(
      { auth: "public" },
      async () => {
        throw new Error("secret detail");
      },
      deps(null),
    );
    const res = await boom(req("GET"));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("secret detail");
  });

  test("a handler's own Response passes through, made no-store", async () => {
    const route = defineRoute(
      { auth: "public" },
      async () => new Response("hi", { status: 201 }),
      deps(null),
    );
    const res = await route(req("GET"));
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toContain("no-store");
  });
});

describe("defineRoute observability", () => {
  const observed = (actor: Actor | null) => {
    const report = vi.fn();
    const recordRequest = vi.fn();
    return { report, recordRequest, deps: { ...deps(actor), report, metrics: { recordRequest } } };
  };

  test("an inbound id is ignored unless trusted: a caller cannot reuse another request's id", async () => {
    const { deps: d } = observed(null);
    const route = defineRoute({ auth: "public" }, async () => ({}), d);
    const res = await route(req("GET", { headers: { "x-request-id": "abc-1" } }));
    expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("a metrics sink that throws never costs the caller the response", async () => {
    const { deps: d } = observed(null);
    const route = defineRoute({ auth: "public" }, async () => ({ ok: true }), {
      ...d,
      metrics: {
        recordRequest: () => {
          throw new Error("sink down");
        },
      },
    });
    const res = await route(req("GET"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("a sink that keeps throwing is reported at warn, at most once a minute", async () => {
    const { deps: d, report } = observed(null);
    let clock = 0;
    const sink = {
      recordRequest: () => {
        throw new Error("sink down");
      },
    };
    const route = defineRoute({ auth: "public", name: "x" }, async () => ({}), {
      ...d,
      metrics: sink,
      now: () => clock,
    });
    await route(req("GET"));
    clock = 30_000;
    await route(req("GET"));
    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith("warn", expect.any(Error), {
      kind: "metricsSink",
      route: "x",
    });
    clock = 60_000;
    await route(req("GET"));
    expect(report).toHaveBeenCalledTimes(2);
  });

  test("every response carries a request id: the safe inbound one when trusted, else a fresh UUID", async () => {
    const { deps: base } = observed(null);
    const d = { ...base, trustRequestId: true };
    const route = defineRoute({ auth: "public" }, async ({ requestId }) => ({ requestId }), d);
    const kept = await route(req("GET", { headers: { "x-request-id": "abc-1" } }));
    expect(kept.headers.get("x-request-id")).toBe("abc-1");
    expect(await kept.json()).toEqual({ requestId: "abc-1" });
    const fresh = await route(req("GET", { headers: { "x-request-id": "bad id\n" } }));
    expect(fresh.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    const refused = await defineRoute({ auth: "user" }, async () => ({}), d)(req("GET"));
    expect(refused.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("an unexpected throw is reported once with the request id and route", async () => {
    const { deps: base, report } = observed(null);
    const d = { ...base, trustRequestId: true };
    const boom = new Error("db down");
    const route = defineRoute(
      { auth: "public", name: "things.list" },
      async () => {
        throw boom;
      },
      d,
    );
    const res = await route(req("GET", { headers: { "x-request-id": "r1" } }));
    expect(res.status).toBe(500);
    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith("error", boom, {
      requestId: "r1",
      route: "things.list",
      method: "GET",
    });
  });

  test("an AppError is the caller's problem, not reported", async () => {
    const { deps: d, report } = observed(null);
    const route = defineRoute(
      { auth: "public" },
      async () => {
        throw new AppError("NOT_FOUND");
      },
      d,
    );
    expect((await route(req("GET"))).status).toBe(404);
    expect(report).not.toHaveBeenCalled();
  });

  test("records each request by name, method and status", async () => {
    const { deps: d, recordRequest } = observed(null);
    const route = defineRoute(
      { auth: "public", name: "things.create" },
      async () => Response.json({}, { status: 201 }),
      d,
    );
    await route(req("POST", { headers: sameSite }));
    await defineRoute({ auth: "public" }, async () => ({}), d)(req("GET"));
    expect(recordRequest).toHaveBeenNthCalledWith(
      1,
      "things.create",
      "POST",
      201,
      expect.any(Number),
    );
    expect(recordRequest).toHaveBeenNthCalledWith(2, "unnamed", "GET", 200, expect.any(Number));
  });
});

test("notFound() inside a handler is rethrown for Next, not reported", async () => {
  const report = vi.fn();
  const route = defineRoute({ auth: "public" }, async () => notFound(), { ...deps(null), report });
  await expect(route(req("GET"))).rejects.toThrow();
  expect(report).not.toHaveBeenCalled();
});
