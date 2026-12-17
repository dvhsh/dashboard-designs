/**
 * @file kv.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Memory and Redis Kv: TTLs, counters that keep their first TTL, eviction.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { memoryKv } from "@/lib/kv";

describe("memoryKv", () => {
  test("values expire after their TTL", async () => {
    let now = 0;
    const kv = memoryKv(() => now);
    await kv.set("a", "1", 10);
    await kv.set("b", "2");
    expect(await kv.get("a")).toBe("1");
    now = 10_000;
    expect(await kv.get("a")).toBeNull();
    expect(await kv.get("b")).toBe("2");
    await kv.del("b");
    expect(await kv.get("b")).toBeNull();
    await expect(kv.ping()).resolves.toBeUndefined();
  });

  test("incrBy keeps the TTL set when the key was created", async () => {
    let now = 0;
    const kv = memoryKv(() => now);
    expect(await kv.incrBy("c", 1, 10)).toBe(1);
    now = 9_000;
    expect(await kv.incrBy("c", 2, 10)).toBe(3);
    now = 10_000;
    expect(await kv.incrBy("c", 1, 10)).toBe(1);
  });

  test("take reads a key once", async () => {
    const kv = memoryKv();
    await kv.set("k", "v");
    expect(await kv.take("k")).toBe("v");
    expect(await kv.take("k")).toBeNull();
  });

  test("drops the oldest key past maxEntries", async () => {
    const kv = memoryKv(Date.now, 2);
    await kv.set("a", "1");
    await kv.set("b", "2");
    await kv.set("c", "3");
    expect(await kv.get("a")).toBeNull();
    expect(await kv.get("c")).toBe("3");
  });
});
