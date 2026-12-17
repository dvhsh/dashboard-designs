/**
 * @file define-route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description defineRoute: cross-site, auth modes, permission, rate limit, body, errors, no-store.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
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
