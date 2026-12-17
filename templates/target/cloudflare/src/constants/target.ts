/**
 * @file target.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The deploy target this app was generated for.
 * @whererun [SERVER]
 */

/** Read by env.ts: Redis and DATABASE_URL are required in production on Coolify only. */
export const TARGET = "cloudflare" as "coolify" | "cloudflare";
