/**
 * @file kv-store.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's Kv on Coolify: Redis in production, memory in dev and tests.
 * @whererun [SERVER]
 */

import { createClient } from "redis";
import { env } from "@/lib/env";
import { type Kv, memoryKv } from "@/lib/kv";
import { reportError } from "@/lib/observability/report-error";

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
