/**
 * @file kv.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Memory and Redis Kv: TTLs, counters that keep their first TTL, eviction.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { getKv, memoryKv, type RedisClient, redisKv } from "@/lib/kv";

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

describe("redisKv", () => {
  const fake = () => {
    const tx = { incrBy: vi.fn(), expire: vi.fn(), exec: vi.fn(async () => [4, 1]) };
    tx.incrBy.mockReturnValue(tx);
    tx.expire.mockReturnValue(tx);
    const client = {
      isOpen: false,
      connect: vi.fn(async () => {}),
      get: vi.fn(async () => "v"),
      set: vi.fn(async () => "OK"),
      del: vi.fn(async () => 1),
      getDel: vi.fn(async () => "once"),
      ping: vi.fn(async () => "PONG"),
      multi: () => tx,
    };
    return { client, tx, kv: redisKv(client as unknown as RedisClient) };
  };

  test("connects once, on first use", async () => {
    const { client, kv } = fake();
    expect(client.connect).not.toHaveBeenCalled();
    await kv.get("k");
    await kv.ping();
    expect(client.connect).toHaveBeenCalledTimes(1);
  });

  test("retries the connection after a failed connect", async () => {
    const { client, kv } = fake();
    client.connect.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    await expect(kv.get("k")).rejects.toThrow("ECONNREFUSED");
    expect(await kv.get("k")).toBe("v");
    expect(client.connect).toHaveBeenCalledTimes(2);
  });

  test("set passes EX only with a TTL; del forwards", async () => {
    const { client, kv } = fake();
    await kv.set("k", "v", 5);
    await kv.set("k", "v");
    await kv.del("k");
    expect(client.set).toHaveBeenNthCalledWith(1, "k", "v", { EX: 5 });
    expect(client.set).toHaveBeenNthCalledWith(2, "k", "v");
    expect(client.del).toHaveBeenCalledWith("k");
  });

  test("take is one GETDEL", async () => {
    const { client, kv } = fake();
    expect(await kv.take("k")).toBe("once");
    expect(client.getDel).toHaveBeenCalledWith("k");
  });

  test("incrBy runs INCRBY and EXPIRE NX in one transaction", async () => {
    const { tx, kv } = fake();
    expect(await kv.incrBy("k", 2, 60)).toBe(4);
    expect(tx.incrBy).toHaveBeenCalledWith("k", 2);
    expect(tx.expire).toHaveBeenCalledWith("k", 60, "NX");
  });
});

describe("getKv", () => {
  test("is one store per process", () => {
    expect(getKv(undefined)).toBe(getKv("redis://ignored:6379"));
  });
});

describe("getKv with a Redis URL", () => {
  test("builds a Redis store without connecting", () => {
    delete (globalThis as { __kv?: unknown }).__kv;
    const kv = getKv("redis://localhost:6379");
    expect(getKv(undefined)).toBe(kv);
    expect(typeof kv.incrBy).toBe("function");
  });

  test("the Redis client reports errors instead of crashing the process", () => {
    delete (globalThis as { __kv?: unknown }).__kv;
    const onError = vi.fn();
    getKv("redis://localhost:6379", onError);
    const client = (globalThis as { __redis?: RedisClient }).__redis;
    expect(() => client?.emit("error", new Error("socket closed"))).not.toThrow();
    expect(onError).toHaveBeenCalled();
    delete (globalThis as { __kv?: unknown }).__kv;
    delete (globalThis as { __kv?: unknown }).__kv;
  });
});
