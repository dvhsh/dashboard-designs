/**
 * @file routes.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Ingest and probe routes: caps, validation, auth and status codes.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { RouteDeps } from "@/lib/http/define-route";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";
import { clientErrorRoute, readyRoute, vitalsRoute } from "@/lib/observability/routes";

const APP = "http://localhost:3000";

const deps = (actor: Actor | null = null) => {
  const report = vi.fn();
  const limiter = createRateLimiter({ kv: memoryKv() });
  const d: RouteDeps = {
    appUrl: APP,
    actor: async () => actor,
    limiter: () => limiter,
    report,
    metrics: { recordRequest: () => {} },
  };
  return { d, report };
};

const post = (body: string) =>
  new Request(`${APP}/api/x`, {
    method: "POST",
    body,
    headers: { "content-type": "application/json", origin: APP, "sec-fetch-site": "same-origin" },
  });

describe("clientErrorRoute", () => {
  test("a valid report is 200 and stays out of the server error counter", async () => {
    const { d, report } = deps();
    const res = await clientErrorRoute(d)(post('{"message":"boom","digest":"d1","pathname":"/a"}'));
    expect(res.status).toBe(200);
    expect(report).not.toHaveBeenCalled();
  });

  test("a message over 2000 characters is 400", async () => {
    const { d, report } = deps();
    const res = await clientErrorRoute(d)(post(JSON.stringify({ message: "x".repeat(2001) })));
    expect(res.status).toBe(400);
    expect(report).not.toHaveBeenCalled();
  });

  test("a body over 16 KiB is 413", async () => {
    const { d } = deps();
    const res = await clientErrorRoute(d)(
      post(JSON.stringify({ message: "x", pad: "p".repeat(17_000) })),
    );
    expect(res.status).toBe(413);
  });

  test("rate limited per IP at 20 a minute", async () => {
    const { d } = deps();
    const route = clientErrorRoute(d);
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await route(post('{"message":"x"}'))).status);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe("vitalsRoute", () => {
  const vital = { metric: "LCP", rating: "good", value: 1000 };

  test("a valid batch is 204", async () => {
    const { d } = deps();
    const res = await vitalsRoute(d)(post(JSON.stringify({ pathname: "/", vitals: [vital] })));
    expect(res.status).toBe(204);
  });

  test("21 vitals is 400", async () => {
    const { d } = deps();
    const res = await vitalsRoute(d)(
      post(JSON.stringify({ pathname: "/", vitals: Array(21).fill(vital) })),
    );
    expect(res.status).toBe(400);
  });
});

describe("readyRoute", () => {
  const get = () => new Request(`${APP}/api/ready`);

  test("200 when database and cache answer", async () => {
    const { d } = deps();
    const res = await readyRoute(d, { db: async () => {}, kv: async () => {} })(get());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ db: "ok", kv: "ok" });
  });

  test("503 without naming what is down; the log names it", async () => {
    const { d, report } = deps();
    const down = new Error("ECONNREFUSED");
    const res = await readyRoute(d, {
      db: async () => {
        throw down;
      },
      kv: async () => {},
    })(get());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ready: false });
    expect(report).toHaveBeenCalledWith("warn", down, { kind: "ready", probe: "db" });
  });

  test("a probe that stays down is reported once, and again after it recovers and fails", async () => {
    const { d, report } = deps();
    let up = false;
    const route = readyRoute(d, {
      db: async () => {
        if (!up) throw new Error("down");
      },
    });
    await route(get());
    await route(get());
    expect(report).toHaveBeenCalledTimes(1);
    up = true;
    expect((await route(get())).status).toBe(200);
    up = false;
    await route(get());
    expect(report).toHaveBeenCalledTimes(2);
  });
});
