/**
 * @file kv-store.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workers KV adapter: TTL floor, counters, take, ping.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { type KvNamespaceLike, kvFromBinding } from "@/lib/kv-store";

/** A fake KV namespace that records the TTL of each put. */
const fakeNs = () => {
  const data = new Map<string, string>();
  const ttls: (number | undefined)[] = [];
  const ns: KvNamespaceLike = {
    get: async (key) => data.get(key) ?? null,
    put: async (key, value, opts) => {
      data.set(key, value);
      ttls.push(opts?.expirationTtl);
    },
    delete: async (key) => {
      data.delete(key);
    },
  };
  return { ns, data, ttls };
};

describe("kvFromBinding", () => {
  test("incrBy counts and clamps the TTL to 60 seconds", async () => {
    const { ns, ttls } = fakeNs();
    const kv = kvFromBinding(ns);
    expect(await kv.incrBy("k", 1, 10)).toBe(1);
    expect(await kv.incrBy("k", 1, 10)).toBe(2);
    expect(ttls).toEqual([60, 60]);
  });

  test("set keeps a TTL above the floor and omits it when absent", async () => {
    const { ns, ttls } = fakeNs();
    const kv = kvFromBinding(ns);
    await kv.set("a", "1", 300);
    await kv.set("b", "1");
    expect(ttls).toEqual([300, undefined]);
  });

  test("take reads then deletes", async () => {
    const { ns, data } = fakeNs();
    const kv = kvFromBinding(ns);
    await kv.set("t", "v");
    expect(await kv.take("t")).toBe("v");
    expect(data.has("t")).toBe(false);
    expect(await kv.take("t")).toBeNull();
  });

  test("get, del and ping", async () => {
    const { ns } = fakeNs();
    const kv = kvFromBinding(ns);
    await kv.set("a", "1");
    expect(await kv.get("a")).toBe("1");
    await kv.del("a");
    expect(await kv.get("a")).toBeNull();
    await expect(kv.ping()).resolves.toBeUndefined();
  });

  test("incrBy still counts when KV refuses the write (1 write/s per key)", async () => {
    const { ns } = fakeNs();
    await ns.put("k", "4");
    const busy: KvNamespaceLike = {
      ...ns,
      put: async () => {
        throw new Error("KV PUT failed: 429 Too Many Requests");
      },
    };
    expect(await kvFromBinding(busy).incrBy("k", 1, 60)).toBe(5);
  });
});
