/**
 * @file adapter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Postgres adapter for the repository interface: one jsonb document table per collection.
 *   The only file that imports the driver.
 * @whererun [SERVER]
 */

import { Pool } from "pg";
import { withRetry } from "@/lib/db/retry";
import {
  assertName,
  type Collection,
  type Db,
  type Doc,
  type FindManyOptions,
  pageSize,
  type Repo,
  type Where,
} from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { newId } from "@/utils/id";

/** Anything that runs a parameterised query: a pg Pool, a pg client in a transaction, or PGlite. */
export type Queryable = {
  query: <R = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<{ rows: R[] }>;
};

/** A Queryable that can also open a transaction. */
export type SqlClient = Queryable & {
  transaction: <R>(work: (tx: Queryable) => Promise<R>) => Promise<R>;
  close: () => Promise<void>;
};

/** SQLSTATE codes for unique violation, serialization failure and deadlock. */
const UNIQUE = "23505";
const RETRYABLE = new Set(["40001", "40P01"]);

const sqlState = (error: unknown): unknown => (error as { code?: unknown } | null)?.code;

/**
 * Write conflicts and deadlocks are worth another attempt.
 * @param error Anything thrown in a transaction.
 */
export const isRetryable = (error: unknown): boolean => RETRYABLE.has(String(sqlState(error)));

const conflicts = async <R>(run: () => Promise<R>): Promise<R> => {
  try {
    return await run();
  } catch (error) {
    if (sqlState(error) === UNIQUE) throw new AppError("CONFLICT", "That already exists.");
    throw error;
  }
};

const table = (collection: Collection<Doc>): string => `"${assertName(collection.name)}"`;

type Row = { doc: Doc };

const repoFor = <T extends Doc>(q: Queryable, collection: Collection<T>): Repo<T> => {
  const t = table(collection as unknown as Collection<Doc>);
  const one = async (text: string, params: unknown[]): Promise<T | null> =>
    ((await q.query<Row>(text, params)).rows[0]?.doc as T | undefined) ?? null;
  return {
    findById: (id) => one(`select doc from ${t} where id = $1`, [id]),
    findOne: (where: Where<T>) =>
      one(`select doc from ${t} where doc @> $1::jsonb limit 1`, [JSON.stringify(where)]),
    findMany: async ({ where = {}, limit, after, order = "asc" }: FindManyOptions<T> = {}) => {
      const size = pageSize(limit);
      const dir = order === "asc" ? "asc" : "desc";
      const params: unknown[] = [JSON.stringify(where), size + 1];
      const cursor =
        after === undefined ? "" : `and id ${dir === "asc" ? ">" : "<"} $${params.push(after)}`;
      const { rows } = await q.query<Row>(
        `select doc from ${t} where doc @> $1::jsonb ${cursor} order by id ${dir} limit $2`,
        params,
      );
      const items = rows.slice(0, size).map((row) => row.doc as T);
      return { items, next: rows.length > size ? (items.at(-1)?.id ?? null) : null };
    },
    insert: (input) =>
      conflicts(async () => {
        const doc = { ...input, id: input.id ?? newId() } as T;
        await q.query(`insert into ${t} (id, doc) values ($1, $2::jsonb)`, [
          doc.id,
          JSON.stringify(doc),
        ]);
        return doc;
      }),
    update: (id, patch) =>
      conflicts(() => {
        const { id: _ignored, ...fields } = patch as Record<string, unknown>;
        return one(`update ${t} set doc = doc || $2::jsonb where id = $1 returning doc`, [
          id,
          JSON.stringify(fields),
        ]);
      }),
    remove: async (id) =>
      (await q.query(`delete from ${t} where id = $1 returning id`, [id])).rows.length === 1,
  };
};

/**
 * A Db over any SqlClient. Exported so tests can run it on PGlite.
 * @param client Connection to use.
 * @param inTx The open transaction, when this handle belongs to one.
 */
export const sqlDb = (client: SqlClient, inTx?: Queryable): Db => ({
  repo: (collection) => repoFor(inTx ?? client, collection),
  transaction: (work) =>
    inTx
      ? work(sqlDb(client, inTx))
      : withRetry(() => client.transaction((tx) => work(sqlDb(client, tx))), {
          retryable: isRetryable,
        }),
  ping: async () => {
    await client.query("select 1");
  },
  close: () => client.close(),
});

/**
 * Create each collection's table, its containment index and its declared indexes.
 * Index failures (say, duplicates blocking a unique index) are reported, never thrown.
 * @param q Connection.
 * @param collections Collections to create.
 * @param onError Report hook.
 */
export const ensureSchema = async (
  q: Queryable,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
): Promise<void> => {
  for (const collection of collections) {
    const t = table(collection);
    const name = assertName(collection.name);
    await q.query(`create table if not exists ${t} (id text primary key, doc jsonb not null)`);
    const statements = [
      `create index if not exists "${name}_doc" on ${t} using gin (doc jsonb_path_ops)`,
      ...(collection.indexes ?? []).map(
        (index) =>
          `create ${index.unique ? "unique " : ""}index if not exists "${name}_${index.fields.join("_")}" on ${t} (${index.fields
            .map((f) => `(doc->>'${assertName(f)}')`)
            .join(", ")})`,
      ),
    ];
    for (const statement of statements) await q.query(statement).catch(onError);
  }
};

/**
 * Wrap a pg Pool as a SqlClient. Each transaction gets its own pooled connection.
 * @param pool A pg Pool.
 */
export const poolClient = (pool: Pool): SqlClient => ({
  query: async (text, params) => pool.query(text, params) as never,
  transaction: async (work) => {
    const conn = await pool.connect();
    try {
      await conn.query("begin");
      const result = await work({
        query: async (text, params) => conn.query(text, params) as never,
      });
      await conn.query("commit");
      return result;
    } catch (error) {
      await conn.query("rollback");
      throw error;
    } finally {
      conn.release();
    }
  },
  close: () => pool.end(),
});

/**
 * Connect, create tables and indexes, and return the handle.
 * @param url Postgres connection string.
 * @param collections Collections to create.
 * @param onError Index build failures.
 */
export const connectDb = async (
  url: string,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
): Promise<Db> => {
  const client = poolClient(new Pool({ connectionString: url, max: 10 }));
  await ensureSchema(client, collections, onError);
  return sqlDb(client);
};
