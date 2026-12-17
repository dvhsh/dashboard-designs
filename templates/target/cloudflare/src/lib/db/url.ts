/**
 * @file url.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Where the database lives on Cloudflare: the Hyperdrive binding for Postgres. D1 reads its own binding and ignores this.
 * @whererun [SERVER]
 */

import { maybeBindings } from "@/lib/cloudflare/env";
import { env } from "@/lib/env";

/** The HYPERDRIVE binding, when this Worker has one and runs in a request. */
const hyperdrive = () =>
  (maybeBindings() as { HYPERDRIVE?: { connectionString: string } } | undefined)?.HYPERDRIVE;

/**
 * Postgres through Hyperdrive when the HYPERDRIVE binding exists, else DATABASE_URL (tests,
 * scripts). D1 apps have neither and never use the value.
 */
export const databaseUrl = (): string => hyperdrive()?.connectionString ?? env.DATABASE_URL ?? "";

/**
 * Whether a database handle may outlive the request that made it. A Worker ties sockets to
 * their request, so a pg pool through Hyperdrive is built per request. D1 bindings are shared.
 */
export const shareConnections = (): boolean => hyperdrive() === undefined;
