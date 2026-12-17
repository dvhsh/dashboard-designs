/**
 * @file kv-store.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's Kv on Cloudflare: Workers KV, memory when there is no binding (tests, build).
 * @whererun [SERVER]
 */

import { maybeBindings } from "@/lib/cloudflare/env";
import { type Kv, memoryKv } from "@/lib/kv";

/** Workers KV refuses a TTL under 60 seconds. */
const TTL_FLOOR = 60;

/** The part of a KVNamespace binding this adapter uses. */
export type KvNamespaceLike = {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string, opts?: { expirationTtl?: number }) => Promise<void>;
  delete: (key: string) => Promise<void>;
};

const ttl = (seconds?: number) =>
  seconds ? { expirationTtl: Math.max(Math.ceil(seconds), TTL_FLOOR) } : undefined;

/**
 * Kv on Workers KV. KV is eventually consistent across locations and has no atomic ops:
 * `take` and `incrBy` are read-then-write, so rate limits undercount under bursts: a burst on
 * one key is limited by what KV has stored, which lags. Exact limits need Durable Objects.
 * TTLs under 60 s are raised to 60 s.
 * @param ns The KV binding.
 */
export const kvFromBinding = (ns: KvNamespaceLike): Kv => ({
  get: (key) => ns.get(key),
  set: (key, value, ttlSeconds) => ns.put(key, value, ttl(ttlSeconds)),
  del: (key) => ns.delete(key),
  take: async (key) => {
    const value = await ns.get(key);
    if (value !== null) await ns.delete(key);
    return value;
  },
  incrBy: async (key, by, ttlSeconds) => {
    const next = Number((await ns.get(key)) ?? 0) + by;
    // KV allows about one write per second per key. Under a burst the write is refused; the
    // count read is still the best answer, and throwing would make the limiter fail open.
    await ns.put(key, String(next), ttl(ttlSeconds)).catch(() => undefined); // see above
    return next;
  },
  ping: async () => {
    await ns.get("__ping");
  },
});

const fallback = globalThis as typeof globalThis & { __kv?: Kv };

/** The KV binding of the current request, memory outside one (tests, build). */
const current = (): Kv => {
  const ns = maybeBindings()?.KV;
  if (ns) return kvFromBinding(ns);
  fallback.__kv ??= memoryKv();
  return fallback.__kv;
};

/**
 * The app's Kv. Each call looks up the store afresh, so a Kv taken outside a request (and cached,
 * as auth is) still reaches Workers KV inside one instead of keeping the memory fallback.
 */
export const getKv = (): Kv => ({
  get: (key) => current().get(key),
  set: (key, value, ttlSeconds) => current().set(key, value, ttlSeconds),
  del: (key) => current().del(key),
  take: (key) => current().take(key),
  incrBy: (key, by, ttlSeconds) => current().incrBy(key, by, ttlSeconds),
  ping: () => current().ping(),
});
