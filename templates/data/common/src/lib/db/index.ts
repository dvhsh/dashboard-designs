/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's database handle: one connection per process, kept across dev hot reloads.
 * @whererun [SERVER]
 */

import { connectDb } from "@/lib/db/adapter";
import { COLLECTIONS } from "@/lib/db/collections";
import type { Db } from "@/lib/db/types";
import { databaseUrl, shareConnections } from "@/lib/db/url";
import { reportError } from "@/lib/observability/report-error";

const store = globalThis as typeof globalThis & { __db?: Promise<Db> };

/** Options for {@link getDb}; the defaults are the app's real config. */
export type GetDbOptions = {
  url?: string;
  connect?: typeof connectDb;
  /** Index build failures. They never stop start-up. Reported at warn by default. */
  onError?: (error: unknown) => void;
  /** Keep one handle per process. False builds one per call (Postgres through Hyperdrive). */
  share?: boolean;
};

/**
 * The connected database. A failed connect is forgotten, so the next call retries.
 * @param options Overrides for tests.
 */
export const getDb = ({
  url = databaseUrl(),
  connect = connectDb,
  onError = (error) => reportError("warn", error, { kind: "dbIndex" }),
  share = shareConnections(),
}: GetDbOptions = {}): Promise<Db> => {
  if (!share) return connect(url, COLLECTIONS, onError);
  store.__db ??= connect(url, COLLECTIONS, onError).catch((error: unknown) => {
    store.__db = undefined;
    throw error;
  });
  return store.__db;
};
