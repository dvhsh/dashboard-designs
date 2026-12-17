/**
 * @file kv.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Short-lived key-value store: Redis in production, memory in dev and tests.
 * @whererun [SERVER]
 */

import { createClient } from "redis";
import { env } from "@/lib/env";
import { reportError } from "@/lib/observability/report-error";

/** The one Redis seam. Rate limits and misc keys go through this; never import redis elsewhere. */
export type Kv = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string, ttlSeconds?: number) => Promise<void>;
  del: (key: string) => Promise<void>;
  /** Read and delete in one step, so a one-time token is used once. */
  take: (key: string) => Promise<string | null>;
  /** Add `by` to a counter and return the new value. The TTL is set only when the key is new. */
  incrBy: (key: string, by: number, ttlSeconds: number) => Promise<number>;
  ping: () => Promise<void>;
};

type Entry = { value: string; expiresAt: number };

/**
 * In-process store with TTLs. Not shared between instances: dev and tests only.
 * @param now Clock in ms, injectable for tests.
 * @param maxEntries Oldest keys are dropped past this.
 */
export const memoryKv = (now: () => number = Date.now, maxEntries = 10_000): Kv => {
  const map = new Map<string, Entry>();
  const live = (key: string): Entry | undefined => {
    const entry = map.get(key);
    if (entry && entry.expiresAt <= now()) map.delete(key);
    return map.get(key);
  };
  const put = (key: string, value: string, ttlSeconds?: number) => {
    map.delete(key);
    map.set(key, {
      value,
      expiresAt: ttlSeconds ? now() + ttlSeconds * 1000 : Number.POSITIVE_INFINITY,
    });
    if (map.size > maxEntries) map.delete(map.keys().next().value as string);
  };
  return {
    get: async (key) => live(key)?.value ?? null,
    set: async (key, value, ttlSeconds) => put(key, value, ttlSeconds),
    del: async (key) => {
      map.delete(key);
    },
    take: async (key) => {
      const value = live(key)?.value ?? null;
      map.delete(key);
      return value;
    },
    incrBy: async (key, by, ttlSeconds) => {
      const entry = live(key);
      const next = Number(entry?.value ?? 0) + by;
      if (entry) entry.value = String(next);
      else put(key, String(next), ttlSeconds);
      return next;
    },
    ping: async () => {},
  };
};

/** Build a node-redis client. Unconnected; Kv connects on first use. */
const makeClient = (url: string) => createClient({ url });

/** A node-redis client, as {@link makeClient} builds it. */
export type RedisClient = ReturnType<typeof makeClient>;

/**
 * Kv on Redis. Connects on first use; INCRBY and EXPIRE NX run in one MULTI.
 * @param client An unconnected node-redis client.
 */
export const redisKv = (client: RedisClient): Kv => {
  let ready: Promise<unknown> | undefined;
  const conn = async (): Promise<RedisClient> => {
    // A failed connect is forgotten, so the next call retries instead of failing forever.
    ready ??= client.isOpen
      ? Promise.resolve()
      : client.connect().catch((error: unknown) => {
          ready = undefined;
          throw error;
        });
    await ready;
    return client;
  };
  return {
    get: async (key) => (await conn()).get(key),
    set: async (key, value, ttlSeconds) => {
      const c = await conn();
      await (ttlSeconds ? c.set(key, value, { EX: ttlSeconds }) : c.set(key, value));
    },
    del: async (key) => {
      await (await conn()).del(key);
    },
    // GETDEL needs Redis 6.2+.
    take: async (key) => (await conn()).getDel(key),
    incrBy: async (key, by, ttlSeconds) => {
      const [count] = await (await conn())
        .multi()
        .incrBy(key, by)
        .expire(key, ttlSeconds, "NX")
        .exec();
      return Number(count);
    },
    ping: async () => {
      await (await conn()).ping();
    },
  };
};

const globalKv = globalThis as typeof globalThis & { __kv?: Kv; __redis?: RedisClient };

/**
 * The app's Kv: one per process, kept across dev hot reloads.
 * @param url Redis URL. Defaults to env.REDIS_URL; memory when unset (never in production, env enforces it).
 * @param onError Redis client errors (socket loss, reconnects). Reported at warn by default.
 *   Without a listener node-redis would throw and crash the process.
 */
export const getKv = (
  url: string | undefined = env.REDIS_URL,
  onError: (error: unknown) => void = (error) => reportError("warn", error, { kind: "redis" }),
): Kv => {
  if (!globalKv.__kv && url) {
    const client = makeClient(url).on("error", onError);
    globalKv.__redis = client;
    globalKv.__kv = redisKv(client);
  }
  globalKv.__kv ??= memoryKv();
  return globalKv.__kv;
};
