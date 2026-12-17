/**
 * @file test-db.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A clean in-memory Postgres (PGlite) per test: no service container needed.
 * @whererun [SERVER]
 */

import { PGlite } from "@electric-sql/pglite";
import { ensureSchema, type SqlClient, sqlDb } from "@/lib/db/adapter";
import { COLLECTIONS } from "@/lib/db/collections";
import type { Collection, Db, Doc } from "@/lib/db/types";

let pg: PGlite | undefined;

/**
 * PGlite as a SqlClient.
 * @param db A PGlite instance.
 */
export const pgliteClient = (db: PGlite): SqlClient => ({
  query: async (text, params) => db.query(text, params) as never,
  transaction: (work) =>
    db.transaction((tx) =>
      work({ query: async (text, params) => tx.query(text, params) as never }),
    ),
  close: async () => {},
});

/**
 * PGlite shaped like a pg Pool, for better-auth's Kysely adapter. One shared connection:
 * fine for tests, which run one query at a time.
 * @param db A PGlite instance.
 */
export const pglitePool = (db: PGlite) => {
  const client = {
    query: async (text: string, params?: unknown[]) => {
      const result = await db.query(text, params);
      return {
        rows: result.rows,
        rowCount: result.affectedRows ?? result.rows.length,
        command: text.trim().split(/\s/)[0]?.toUpperCase(),
      };
    },
    release: () => {},
  };
  return { connect: async () => client, end: async () => {} };
};

/**
 * An empty Db with the app's collections and any extra ones.
 * @param extra Collections a test needs beyond the app's.
 */
export const openTestDb = async (extra: Collection<Doc>[] = []): Promise<Db> => {
  pg ??= new PGlite();
  const client = pgliteClient(pg);
  const all = [...COLLECTIONS, ...extra];
  await ensureSchema(client, all, (error) => {
    throw error;
  });
  for (const c of all) await client.query(`truncate "${c.name}"`);
  return sqlDb(client);
};
