/**
 * @file deliver.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One delivery attempt: a signed POST; 2xx delivers, anything else waits for the next backoff step, and the seventh failure gives up. Redirects and timeouts count as failures.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import { webhookDeliveries, webhookEndpoints } from "@/lib/db/collections/webhooks";
import { scopedRepo } from "@/lib/db/scoped";
import type { Db } from "@/lib/db/types";
import { attempt, RETRY_AFTER_MS } from "@/lib/webhooks/deliver";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const setup = async (attempts = 0) => {
  const endpoint = await scopedRepo(db, webhookEndpoints, "org").insert({
    url: "https://hooks.example.com/in",
    secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
    events: ["project.created"],
    enabled: true,
    createdAt: T0.toISOString(),
  });
  const delivery = await scopedRepo(db, webhookDeliveries, "org").insert({
    endpointId: endpoint.id,
    event: "project.created",
    body: '{"type":"project.created"}',
    status: "pending",
    attempts,
    nextAttemptAt: T0.toISOString(),
    lastStatus: null,
    lastError: null,
    createdAt: T0.toISOString(),
    deliveredAt: null,
  });
  return { endpoint, delivery };
};

const reply = (status: number) => vi.fn(async () => new Response(null, { status }));

describe("attempt", () => {
  test("a signed POST that gets 2xx is delivered", async () => {
    const { endpoint, delivery } = await setup();
    const fetcher = reply(204);
    const after = await attempt(delivery, endpoint, { db, fetcher, now: () => T0 });
    expect(after.status).toBe("ok");
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://hooks.example.com/in");
    expect(init.redirect).toBe("manual");
    const h = new Headers(init.headers);
    expect(h.get("webhook-id")).toBe(delivery.id);
    expect(h.get("webhook-timestamp")).toBe(String(Math.floor(T0.getTime() / 1000)));
    expect(h.get("webhook-signature")).toMatch(/^v1,/);
  });

  test("a 500 waits a minute; a redirect counts as a failure too", async () => {
    const { endpoint, delivery } = await setup();
    const after = await attempt(delivery, endpoint, { db, fetcher: reply(500), now: () => T0 });
    expect(after).toMatchObject({ status: "pending", attempts: 1, lastStatus: 500 });
    expect(after.nextAttemptAt).toBe(
      new Date(T0.getTime() + (RETRY_AFTER_MS[0] as number)).toISOString(),
    );
    const again = await attempt(after, endpoint, { db, fetcher: reply(302), now: () => T0 });
    expect(again).toMatchObject({ status: "pending", attempts: 2, lastStatus: 302 });
  });

  test("a timeout is a failure with its reason", async () => {
    const { endpoint, delivery } = await setup();
    const fetcher = vi.fn(async () => {
      throw new DOMException("timed out", "TimeoutError");
    });
    expect(await attempt(delivery, endpoint, { db, fetcher, now: () => T0 })).toMatchObject({
      status: "pending",
      lastError: "TimeoutError",
    });
  });

  test("the seventh failure gives up", async () => {
    const { endpoint, delivery } = await setup(RETRY_AFTER_MS.length);
    expect(
      (await attempt(delivery, endpoint, { db, fetcher: reply(500), now: () => T0 })).status,
    ).toBe("failed");
  });
});
