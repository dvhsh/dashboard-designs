/**
 * @file kv.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Short-lived key-value store seam: the Kv type and the in-memory store. Each deploy target supplies getKv in kv-store.ts.
 * @whererun [SERVER]
 */

/** The one key-value seam. Rate limits and misc keys go through this; never import a store client elsewhere. */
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
