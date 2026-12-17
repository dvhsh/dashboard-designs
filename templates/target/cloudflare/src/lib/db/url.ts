/**
 * @file url.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Where the database lives on Cloudflare: the Hyperdrive binding for Postgres. D1 reads its own binding and ignores this.
 * @whererun [SERVER]
 */

import { maybeBindings } from "@/lib/cloudflare/env";
import { env } from "@/lib/env";

/**
 * Postgres through Hyperdrive when the HYPERDRIVE binding exists, else DATABASE_URL (tests,
 * scripts). D1 apps have neither and never use the value.
 */
export const databaseUrl = (): string => {
  const hyperdrive = (maybeBindings() as { HYPERDRIVE?: { connectionString: string } } | undefined)
    ?.HYPERDRIVE;
  return hyperdrive?.connectionString ?? env.DATABASE_URL ?? "";
};
