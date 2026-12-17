/**
 * @file client.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Browser reporting helpers: vitals batching by path and a crash sender that never rejects.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { createVitalsQueue, sendClientError } from "@/lib/observability/client";
import type { ClientVital } from "@/lib/observability/schemas";

const vital: ClientVital = {
  metric: "LCP",
  rating: "good",
  value: 1200,
  navigationType: "navigate",
};

describe("createVitalsQueue", () => {
  test("sends chunks of at most 20 per path", () => {
    const send = vi.fn((_body: string) => true);
    let path = "/a";
    const queue = createVitalsQueue(send, () => path);
    for (let i = 0; i < 45; i++) queue.push(vital);
    path = "/b";
    queue.push(vital);
    queue.flush();
    const bodies = send.mock.calls.map(([body]) => JSON.parse(body));
    expect(bodies.map((b) => [b.pathname, b.vitals.length])).toEqual([
      ["/a", 20],
      ["/a", 20],
      ["/a", 5],
      ["/b", 1],
    ]);
  });

  test("a second flush sends nothing", () => {
    const send = vi.fn((_body: string) => true);
    const queue = createVitalsQueue(send, () => "/");
    queue.push(vital);
    queue.flush();
    queue.flush();
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("long paths are cut to the schema limit", () => {
    const send = vi.fn((_body: string) => true);
    const queue = createVitalsQueue(send, () => `/${"a".repeat(2000)}`);
    queue.push(vital);
    queue.flush();
    expect(JSON.parse(send.mock.calls[0]?.[0] ?? "").pathname).toHaveLength(1000);
  });
});

describe("sendClientError", () => {
  test("posts the report with keepalive", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response(null));
    await sendClientError({ message: "x" }, fetcher);
    expect(fetcher).toHaveBeenCalledWith(
      "/api/client-error",
      expect.objectContaining({ method: "POST", keepalive: true, body: '{"message":"x"}' }),
    );
  });

  test("resolves when the network fails", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => {
      throw new TypeError("offline");
    });
    await expect(sendClientError({ message: "x" }, fetcher)).resolves.toBeUndefined();
  });

  test("cuts a long message to the schema limit", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response(null));
    await sendClientError({ message: "m".repeat(5000) }, fetcher);
    expect(JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)).message).toHaveLength(2000);
  });
});

test("flush works without Map.groupBy (older browsers)", () => {
  const original = Map.groupBy;
  Object.assign(Map, { groupBy: undefined });
  try {
    const send = vi.fn((_body: string) => true);
    const queue = createVitalsQueue(send, () => "/");
    queue.push(vital);
    expect(() => queue.flush()).not.toThrow();
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    Object.assign(Map, { groupBy: original });
  }
});
