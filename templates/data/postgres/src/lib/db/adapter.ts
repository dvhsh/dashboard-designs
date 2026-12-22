/**
 * @file adapter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Postgres adapter for the repository interface: one jsonb document table per collection.
 *   The only file that imports the driver.
 * @whererun [SERVER]
 */

import { createHash } from "node:crypto";
import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { Pool } from "pg";
import { type CleanList, clampPage, cleanList, seekOf, toCursorPage } from "@/lib/db/list";
import { withRetry } from "@/lib/db/retry";
import {
  assertId,
  assertName,
  type Collection,
  type CursorPageOptions,
  cleanFields,
  cleanWhere,
  type Db,
  type Doc,
  type FindManyOptions,
  type MigrateAuthDeps,
  type OffsetPageOptions,
  pageSize,
  type Repo,
  type Scalar,
  type Where,
} from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { reportError } from "@/lib/observability/report-error";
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

/**
 * Run a write, mapping unique violations to CONFLICT. Inside a transaction the write gets a
 * savepoint, so a caught CONFLICT does not abort the whole transaction (Postgres would).
 * Run writes inside one transaction one after another, never in parallel.
 */
const write = async <R>(q: Queryable, inTx: boolean, run: () => Promise<R>): Promise<R> => {
  if (inTx) await q.query("savepoint repo_write");
  try {
    const result = await run();
    if (inTx) await q.query("release savepoint repo_write");
    return result;
  } catch (error) {
    if (inTx) await q.query("rollback to savepoint repo_write");
    if (sqlState(error) === UNIQUE) throw new AppError("CONFLICT", "account.errors.exists");
    throw error;
  }
};

const table = (collection: Collection<Doc>): string => `"${assertName(collection.name)}"`;

/**
 * Index names are global to the schema and capped at 63 bytes, so they carry a hash of
 * the collection and fields: `a_b` on (c) and `a` on (b, c) never share a name. Unique indexes
 * that key on the JSON type too (`typed`) get a new name, so older untyped ones can be dropped.
 * @param collection Collection name.
 * @param fields Indexed fields.
 * @param typed The index keys on each field's JSON type as well.
 */
export const indexName = (collection: string, fields: string[], typed = false): string => {
  const hash = createHash("sha256")
    .update(`${collection}:${fields.join(",")}${typed ? ":typed" : ""}`)
    .digest("hex");
  return `${`${collection}_${fields.join("_")}`.slice(0, 40)}_${hash.slice(0, 12)}`;
};

/**
 * SQL for a cleaned filter. Field names are checked by cleanWhere, values are parameters.
 * Non-null values use one `@>` (GIN-indexed); null means "null or missing".
 */
const whereSql = (where: Record<string, Scalar>, params: unknown[]): string => {
  const { id, ...fields } = where;
  const clauses: string[] = [];
  if (id !== undefined) clauses.push(`id = $${params.push(id)}`);
  const present = Object.entries(fields).filter(([, v]) => v !== null);
  if (present.length > 0)
    clauses.push(`doc @> $${params.push(JSON.stringify(Object.fromEntries(present)))}::jsonb`);
  for (const [key, value] of Object.entries(fields))
    if (value === null) clauses.push(`coalesce(doc->'${key}', 'null'::jsonb) = 'null'::jsonb`);
  return clauses.length > 0 ? clauses.join(" and ") : "true";
};

/**
 * What a field sorts by: its JSON value, so numbers sort as numbers. Null and missing come first,
 * as on the other databases. ensureSchema indexes this same expression.
 */
const sortKey = (field: string): string =>
  field === "id" ? "id" : `coalesce(doc->'${assertName(field)}', 'null'::jsonb)`;

/** One comparison with a value of its own JSON type; strings compare by their bytes. */
const compareSql = (field: string, op: string, value: Scalar, params: unknown[]): string =>
  typeof value === "string"
    ? `(jsonb_typeof(doc->'${field}') = 'string' and (doc->>'${field}') collate "C" ${op} $${params.push(value)})`
    : `(jsonb_typeof(doc->'${field}') = jsonb_typeof($${params.push(JSON.stringify(value))}::jsonb) and doc->'${field}' ${op} $${params.length}::jsonb)`;

const OPS = { gte: ">=", lt: "<" } as const;

/** SQL for a list's filter, ranges and search. LIKE wildcards in the text are escaped. */
const listSql = ({ where, bounds, search }: CleanList, params: unknown[]): string => {
  const clauses = [
    whereSql(where, params),
    ...bounds.map((b) => compareSql(b.field, OPS[b.op], b.value, params)),
  ];
  if (search) {
    const text = `$${params.push(`%${search.text.replace(/[\\%_]/g, "\\$&")}%`)}`;
    const hits = search.fields.map(
      (f) => `(jsonb_typeof(doc->'${f}') = 'string' and doc->>'${f}' ilike ${text})`,
    );
    clauses.push(`(${hits.join(" or ")})`);
  }
  return clauses.join(" and ");
};

type Row = { doc: Doc };

const repoFor = <T extends Doc>(
  q: Queryable,
  collection: Collection<T>,
  inTx: boolean,
): Repo<T> => {
  const t = table(collection as unknown as Collection<Doc>);
  const one = async (text: string, params: unknown[]): Promise<T | null> =>
    ((await q.query<Row>(text, params)).rows[0]?.doc as T | undefined) ?? null;
  const findById = async (id: string) => one(`select doc from ${t} where id = $1`, [assertId(id)]);
  return {
    findById,
    findOne: async (where: Where<T>) => {
      const params: unknown[] = [];
      return one(
        `select doc from ${t} where ${whereSql(cleanWhere(where), params)} limit 1`,
        params,
      );
    },
    findMany: async ({
      where,
      limit,
      after,
      order = "asc",
      sortBy,
      atMost,
    }: FindManyOptions<T> = {}) => {
      const size = pageSize(limit);
      const dir = order === "asc" ? "asc" : "desc";
      const params: unknown[] = [];
      const filter = whereSql(cleanWhere(where), params);
      if (sortBy !== undefined || atMost !== undefined) {
        const bounds = Object.entries(cleanWhere(atMost ?? {}))
          .map(([k, v]) => ` and ${compareSql(k, "<=", v, params)}`)
          .join("");
        const key = sortKey(sortBy ?? "id");
        const { rows } = await q.query<Row>(
          `select doc from ${t} where ${filter}${bounds} order by ${key} ${dir}, id ${dir} limit $${params.push(size)}`,
          params,
        );
        return { items: rows.map((row) => row.doc as T), next: null };
      }
      const cursor =
        after === undefined
          ? ""
          : `and id ${dir === "asc" ? ">" : "<"} $${params.push(assertId(after))}`;
      const { rows } = await q.query<Row>(
        `select doc from ${t} where ${filter} ${cursor} order by id ${dir} limit $${params.push(size + 1)}`,
        params,
      );
      const items = rows.slice(0, size).map((row) => row.doc as T);
      return { items, next: rows.length > size ? (items.at(-1)?.id ?? null) : null };
    },
    findPage: async ({ page, ...options }: OffsetPageOptions<T> = {}) => {
      const list = cleanList(options);
      const dir = list.desc ? "desc" : "asc";
      const params: unknown[] = [];
      const filter = listSql(list, params);
      const counted = await q.query<{ n: number }>(
        `select count(*)::int as n from ${t} where ${filter}`,
        params,
      );
      const total = counted.rows[0]?.n ?? 0;
      const at = clampPage(page, total, list.size);
      const limit = `limit $${params.push(list.size)} offset $${params.push((at - 1) * list.size)}`;
      const { rows } = await q.query<Row>(
        `select doc from ${t} where ${filter} order by ${sortKey(list.sortBy)} ${dir}, id ${dir} ${limit}`,
        params,
      );
      return { rows: rows.map((row) => row.doc as T), total, page: at, size: list.size };
    },
    findCursorPage: async ({ after, before, ...options }: CursorPageOptions<T> = {}) => {
      const list = cleanList(options);
      const seek = seekOf({ after, before });
      const desc = list.desc !== seek.back;
      const dir = desc ? "desc" : "asc";
      const key = sortKey(list.sortBy);
      const params: unknown[] = [];
      let filter = listSql(list, params);
      if (seek.from) {
        const op = desc ? "<" : ">";
        filter +=
          list.sortBy === "id"
            ? ` and id ${op} $${params.push(seek.from.id)}`
            : ` and (${key}, id) ${op} ($${params.push(JSON.stringify(seek.from.v))}::jsonb, $${params.push(seek.from.id)})`;
      }
      const { rows } = await q.query<Row>(
        `select doc from ${t} where ${filter} order by ${key} ${dir}, id ${dir} limit $${params.push(list.size + 1)}`,
        params,
      );
      return toCursorPage(
        rows.map((row) => row.doc as T),
        list,
        seek,
      );
    },
    insert: (input) =>
      write(q, inTx, async () => {
        const id = input.id === undefined ? newId() : assertId(input.id);
        const doc = { ...cleanFields(input), id } as T;
        await q.query(`insert into ${t} (id, doc) values ($1, $2::jsonb)`, [
          id,
          JSON.stringify(doc),
        ]);
        return doc;
      }),
    update: async (id, patch) => {
      const fields = cleanFields(patch);
      if (Object.keys(fields).length === 0) return findById(id);
      return write(q, inTx, () =>
        one(`update ${t} set doc = doc || $2::jsonb where id = $1 returning doc`, [
          assertId(id),
          JSON.stringify(fields),
        ]),
      );
    },
    updateIf: async (id, expect, patch) => {
      const fields = cleanFields(patch);
      const params: unknown[] = [assertId(id), JSON.stringify(fields)];
      const filter = whereSql(cleanWhere(expect), params);
      return write(q, inTx, () =>
        one(
          `update ${t} set doc = doc || $2::jsonb where id = $1 and ${filter} returning doc`,
          params,
        ),
      );
    },
    updateMany: async (where, patch) => {
      const params: unknown[] = [JSON.stringify(cleanFields(patch))];
      const filter = whereSql(cleanWhere(where), params);
      return write(
        q,
        inTx,
        async () =>
          (
            await q.query(
              `update ${t} set doc = doc || $1::jsonb where ${filter} returning id`,
              params,
            )
          ).rows.length,
      );
    },
    remove: async (id) =>
      (await q.query(`delete from ${t} where id = $1 returning id`, [assertId(id)])).rows.length ===
      1,
  };
};

/**
 * A Db over any SqlClient. Exported so tests can run it on PGlite.
 * @param client Connection to use.
 * @param inTx The open transaction, when this handle belongs to one.
 */
export const sqlDb = (client: SqlClient, inTx?: Queryable): Db => ({
  repo: (collection) => repoFor(inTx ?? client, collection, inTx !== undefined),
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

/** Lock key so instances starting together create the schema one at a time. */
const SCHEMA_LOCK = 7_243_100;

/**
 * Create each collection's table, its containment index and its declared indexes, in one
 * transaction under an advisory lock. Index failures (say, duplicates blocking a unique index)
 * are reported, never thrown. Ids sort in byte order (`collate "C"`), as in MongoDB. Unique indexes
 * key on each field's text and its JSON type, so `1`, `"1"` and `true` stay distinct.
 * @param client Connection.
 * @param collections Collections to create.
 * @param onError Report hook.
 */
export const ensureSchema = (
  client: SqlClient,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
): Promise<void> =>
  client.transaction(async (q) => {
    await q.query("select pg_advisory_xact_lock($1)", [SCHEMA_LOCK]);
    for (const collection of collections) {
      const t = table(collection);
      const name = assertName(collection.name);
      await q.query(
        `create table if not exists ${t} (id text collate "C" primary key, doc jsonb not null)`,
      );
      const statements = [
        `create index if not exists "${indexName(name, ["(doc)"])}" on ${t} using gin (doc jsonb_path_ops)`,
        ...(collection.indexes ?? [])
          .filter((index) => index.sort)
          .map(({ fields: [f = ""] }) => {
            const named = indexName(name, [f, "id"]);
            return `create index if not exists "${named}" on ${t} ((${sortKey(f)}), id)`;
          }),
        ...(collection.indexes ?? [])
          .filter((index) => !index.sort)
          .flatMap((index) => [
            // Older versions built an untyped unique index under the plain name; it made 1 and "1" equal.
            ...(index.unique ? [`drop index if exists "${indexName(name, index.fields)}"`] : []),
            `create ${index.unique ? "unique " : ""}index if not exists "${indexName(name, index.fields, index.unique)}" on ${t} (${index.fields
              .map((f) =>
                index.unique
                  ? `(doc->>'${assertName(f)}'), jsonb_typeof(doc->'${assertName(f)}')`
                  : `(doc->>'${assertName(f)}')`,
              )
              .join(", ")})`,
          ]),
      ];
      for (const statement of statements) {
        await q.query("savepoint schema_index");
        await q.query(statement).then(
          () => q.query("release savepoint schema_index"),
          async (error: unknown) => {
            await q.query("rollback to savepoint schema_index");
            onError(error);
          },
        );
      }
    }
  });

/**
 * Wrap a pg Pool as a SqlClient. Each transaction gets its own pooled connection; a connection
 * whose rollback fails is discarded, not returned to the pool.
 * @param pool A pg Pool.
 */
export const poolClient = (pool: Pool): SqlClient => ({
  query: async (text, params) => pool.query(text, params) as never,
  transaction: async (work) => {
    const conn = await pool.connect();
    let broken: Error | undefined;
    try {
      await conn.query("begin");
      const result = await work({
        query: async (text, params) => conn.query(text, params) as never,
      });
      await conn.query("commit");
      return result;
    } catch (error) {
      await conn.query("rollback").catch((rollbackError: Error) => {
        // The connection is gone: keep the original error for the caller, drop the connection.
        broken = rollbackError;
      });
      throw error;
    } finally {
      conn.release(broken);
    }
  },
  close: () => pool.end(),
});

/** URLs whose schema is in place, so a per-request connect (Hyperdrive) skips the DDL. */
const schemaReady = new Set<string>();

/**
 * Connect, create tables and indexes once per URL, and return the handle. The pool is closed if
 * set-up fails.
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
  try {
    if (!schemaReady.has(url)) {
      await ensureSchema(client, collections, onError);
      schemaReady.add(url);
    }
  } catch (error) {
    await client.close();
    throw error;
  }
  return sqlDb(client);
};

/**
 * better-auth's database: a small pg Pool its Kysely adapter drives. Its tables (user, session,
 * account, verification, apikey) are ordinary relational tables beside the jsonb collections.
 * @param url Postgres connection string.
 */
export const authDatabase = (url: string): BetterAuthOptions["database"] =>
  new Pool({ connectionString: url, max: 5 });

/**
 * Create or extend better-auth's tables. Two instances booting together may race on
 * CREATE TABLE: the loser reports the first failure at warn, runs once more and finds the
 * tables in place. A second failure is thrown.
 * @param options The auth instance's options (`auth.options`).
 * @param deps Overrides for tests.
 */
export const migrateAuth = async (
  options: BetterAuthOptions,
  {
    migrate = async () => (await getMigrations(options)).runMigrations(),
    report = reportError,
  }: MigrateAuthDeps = {},
): Promise<void> => {
  try {
    await migrate();
  } catch (error) {
    report("warn", error, { kind: "authMigration" });
    await migrate();
  }
};
