/**
 * @file env.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cloudflare bindings, read in one place. Only this file imports @opennextjs/cloudflare.
 * @whererun [SERVER]
 */

import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * The Worker's bindings (KV, BUCKET, METRICS, AI, and DB or HYPERDRIVE), typed by `bun run cf-typegen`.
 * Throws outside a request or `wrangler dev` (build, unit tests): call it lazily, never at module load.
 */
export const bindings = (): CloudflareEnv => getCloudflareContext().env;

/**
 * The bindings when there is a Cloudflare context, otherwise undefined. For sinks that must
 * never throw (metrics, logs) and for code that falls back to memory in tests.
 */
export const maybeBindings = (): CloudflareEnv | undefined => {
  try {
    return bindings();
  } catch {
    return undefined;
  }
};
