/**
 * @file adapter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cloudflare D1 adapter for the repository interface. The only file that talks to D1.
 * @whererun [SERVER]
 */

import type { BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { bindings } from "@/lib/cloudflare/env";
import {
  type CleanList,
  clampPage,
  cleanList,
  type Seek,
  seekOf,
  toCursorPage,
} from "@/lib/db/list";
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

/** One prepared D1 statement, as much of it as this adapter uses. */
export type D1Statement = {
  bind: (...values: unknown[]) => D1Statement;
  all: <R = Record<string, unknown>>() => Promise<{ results: R[] }>;
  run: () => Promise<unknown>;
};

/** The part of a D1Database binding this adapter uses. */
export type D1Like = {
  prepare: (sql: string) => D1Statement;
  batch: (statements: D1Statement[]) => Promise<unknown[]>;
};

/**
 * D1 reports a unique index violation only in the message.
 * @param error Anything a D1 call threw.
 */
export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Error && /UNIQUE constraint failed/i.test(error.message);

/** Unique violations surface as CONFLICT; everything else is rethrown as-is. */
const conflicts = async <R>(run: () => Promise<R>): Promise<R> => {
  try {
    return await run();
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError("CONFLICT", "account.errors.exists");
    throw error;
  }
};

const table = (name: string): string => `"${assertName(name)}"`;

/** JSON path for a top-level field. Names are checked by assertName, cleanWhere or cleanFields. */
const pathOf = (field: string): string => `'$.${field}'`;

/** json_type values for each kind of scalar, so true, 1 and "1" never match each other. */
const jsonTypes = (value: Exclude<Scalar, null>): string =>
  typeof value === "boolean"
    ? "('true','false')"
    : typeof value === "number"
      ? "('integer','real')"
      : "('text')";

/** SQLite has no boolean: json_extract returns 1 or 0 for JSON true or false. */
const sqlValue = (value: Exclude<Scalar, null>): string | number =>
  typeof value === "boolean" ? (value ? 1 : 0) : value;

/** Short stable hash so index names never collide across collections. */
const hash = (text: string): string => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

/**
 * An index name unique to the collection and fields. Unique indexes that key on the JSON type too
 * (`typed`) get a new name, so older untyped ones can be dropped.
 * @param collection Collection name.
 * @param fields Indexed fields.
 * @param typed The index keys on each field's JSON type as well.
 */
export const indexName = (collection: string, fields: string[], typed = false): string =>
  `${collection}_${fields.join("_")}`.slice(0, 40) +
  `_${hash(`${collection}:${fields.join(",")}${typed ? ":typed" : ""}`)}`;

/**
 * SQL for a cleaned filter. Field names are checked by cleanWhere, values are parameters.
 * `null` means "null or missing".
 */
const whereSql = (where: Record<string, Scalar>, params: unknown[]): string => {
  const clauses: string[] = [];
  for (const [key, value] of Object.entries(where)) {
    if (key === "id") {
      params.push(value);
      clauses.push("id = ?");
    } else if (value === null) {
      clauses.push(`coalesce(json_type(doc, ${pathOf(key)}), 'null') = 'null'`);
    } else {
      params.push(sqlValue(value));
      clauses.push(
        `json_extract(doc, ${pathOf(key)}) = ? and json_type(doc, ${pathOf(key)}) in ${jsonTypes(value)}`,
      );
    }
  }
  return clauses.length > 0 ? clauses.join(" and ") : "1 = 1";
};

/** What a field sorts by: numbers as numbers, null and missing first. */
const sortKey = (field: string): string =>
  field === "id" ? "id" : `json_extract(doc, ${pathOf(assertName(field))})`;

const OPS = { gte: ">=", lt: "<" } as const;

/** SQL for a list's filter, ranges and search. `instr`, not LIKE: D1 caps a LIKE pattern at 50 bytes. */
const listSql = ({ where, bounds, search }: CleanList, params: unknown[]): string => {
  const clauses = [whereSql(where, params)];
  for (const { field, op, value } of bounds) {
    params.push(value);
    const path = pathOf(field);
    clauses.push(
      `json_extract(doc, ${path}) ${OPS[op]} ? and json_type(doc, ${path}) in ${jsonTypes(value)}`,
    );
  }
  if (search) {
    const hits = search.fields.map((f) => {
      params.push(search.text);
      const path = pathOf(f);
      return `(json_type(doc, ${path}) = 'text' and instr(lower(json_extract(doc, ${path})), lower(?)) > 0)`;
    });
    clauses.push(`(${hits.join(" or ")})`);
  }
  return clauses.join(" and ");
};

/**
 * The rows past a cursor, as filters to read one after another. SQL null equals nothing and an OR
 * would scan the index from its start, so the nulls and the rest are separate reads.
 */
const pastSql = (
  from: NonNullable<Seek["from"]>,
  sortBy: string,
  desc: boolean,
): { sql: string; params: unknown[] }[] => {
  const op = desc ? "<" : ">";
  const key = sortKey(sortBy);
  if (sortBy === "id") return [{ sql: `id ${op} ?`, params: [from.id] }];
  if (from.v === null) {
    const ties = { sql: `${key} is null and id ${op} ?`, params: [from.id] };
    return desc ? [ties] : [ties, { sql: `${key} is not null`, params: [] }];
  }
  // SQLite seeks an expression index on the plain comparison, not on the row value.
  const past = {
    sql: `${key} ${op}= ? and (${key}, id) ${op} (?, ?)`,
    params: [from.v, from.v, from.id],
  };
  return desc ? [past, { sql: `${key} is null`, params: [] }] : [past];
};

const parse = <T extends Doc>(row: { doc: string } | undefined): T | null =>
  row ? (JSON.parse(row.doc) as T) : null;

/** The Worker's DB binding. Typed here so the adapter does not depend on generated types. */
const d1Binding = (): D1Like => (bindings() as unknown as { DB: D1Like }).DB;

/** Writes queued by a transaction, run as one batch when it ends. */
type Queue = D1Statement[];

const repoFor = <T extends Doc>(d1: D1Like, collection: Collection<T>, queue?: Queue): Repo<T> => {
  const t = table(collection.name);
  const rows = async (sql: string, params: unknown[]) =>
    (
      await d1
        .prepare(sql)
        .bind(...params)
        .all<{ doc: string }>()
    ).results;
  /** Run now, or queue when inside a transaction. */
  const exec = async (sql: string, params: unknown[]): Promise<void> => {
    const statement = d1.prepare(sql).bind(...params);
    if (queue) queue.push(statement);
    else await conflicts(() => statement.run());
  };
  const findById = async (id: string) =>
    parse<T>((await rows(`select doc from ${t} where id = ?`, [assertId(id)]))[0]);
  return {
    findById,
    findOne: async (where: Where<T>) => {
      const params: unknown[] = [];
      const sql = `select doc from ${t} where ${whereSql(cleanWhere(where), params)} limit 1`;
      return parse<T>((await rows(sql, params))[0]);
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
          .map(([k, v]) => {
            params.push(v);
            return ` and json_extract(doc, ${pathOf(k)}) <= ?`;
          })
          .join("");
        const key = sortKey(sortBy ?? "id");
        params.push(size);
        const found = await rows(
          `select doc from ${t} where ${filter}${bounds} order by ${key} ${dir}, id ${dir} limit ?`,
          params,
        );
        return { items: found.map((row) => parse<T>(row) as T), next: null };
      }
      let cursor = "";
      if (after !== undefined) {
        params.push(assertId(after));
        cursor = `and id ${dir === "asc" ? ">" : "<"} ?`;
      }
      params.push(size + 1);
      const found = await rows(
        `select doc from ${t} where ${filter} ${cursor} order by id ${dir} limit ?`,
        params,
      );
      const items = found.slice(0, size).map((row) => parse<T>(row) as T);
      return { items, next: found.length > size ? (items.at(-1)?.id ?? null) : null };
    },
    findPage: async ({ page, ...options }: OffsetPageOptions<T> = {}) => {
      const list = cleanList(options);
      const dir = list.desc ? "desc" : "asc";
      const params: unknown[] = [];
      const filter = listSql(list, params);
      const counted = await d1
        .prepare(`select count(*) as n from ${t} where ${filter}`)
        .bind(...params)
        .all<{ n: number }>();
      const total = counted.results[0]?.n ?? 0;
      const at = clampPage(page, total, list.size);
      const found = await rows(
        `select doc from ${t} where ${filter} order by ${sortKey(list.sortBy)} ${dir}, id ${dir} limit ? offset ?`,
        [...params, list.size, (at - 1) * list.size],
      );
      return { rows: found.map((row) => parse<T>(row) as T), total, page: at, size: list.size };
    },
    findCursorPage: async ({ after, before, ...options }: CursorPageOptions<T> = {}) => {
      const list = cleanList(options);
      const seek = seekOf({ after, before });
      const desc = list.desc !== seek.back;
      const dir = desc ? "desc" : "asc";
      const params: unknown[] = [];
      const filter = listSql(list, params);
      const parts = seek.from
        ? pastSql(seek.from, list.sortBy, desc)
        : [{ sql: "1 = 1", params: [] }];
      const found: { doc: string }[] = [];
      for (const part of parts) {
        if (found.length > list.size) break;
        found.push(
          ...(await rows(
            `select doc from ${t} where ${filter} and ${part.sql} order by ${sortKey(list.sortBy)} ${dir}, id ${dir} limit ?`,
            [...params, ...part.params, list.size + 1 - found.length],
          )),
        );
      }
      return toCursorPage(
        found.map((row) => parse<T>(row) as T),
        list,
        seek,
      );
    },
    insert: async (input) => {
      const id = input.id === undefined ? newId() : assertId(input.id);
      const doc = { ...cleanFields(input), id } as T;
      await exec(`insert into ${t} (id, doc) values (?, ?)`, [id, JSON.stringify(doc)]);
      return doc;
    },
    updateMany: async (where, patch) => {
      const fields = Object.entries(cleanFields(patch));
      if (fields.length === 0) return 0;
      const sets = fields.map(([f]) => `${pathOf(f)}, json(?)`).join(", ");
      const params: unknown[] = fields.map(([, v]) => JSON.stringify(v));
      const filter = whereSql(cleanWhere(where), params);
      return (
        await rows(
          `update ${t} set doc = json_set(doc, ${sets}) where ${filter} returning id`,
          params,
        )
      ).length;
    },
    updateIf: async (id, expect, patch) => {
      const key = assertId(id);
      const fields = Object.entries(cleanFields(patch));
      const sets = fields.map(([f]) => `${pathOf(f)}, json(?)`).join(", ");
      const params: unknown[] = [...fields.map(([, v]) => JSON.stringify(v)), key];
      const filter = whereSql(cleanWhere(expect), params);
      const body = fields.length > 0 ? `json_set(doc, ${sets})` : "doc";
      const sql = `update ${t} set doc = ${body} where id = ? and ${filter} returning doc`;
      return parse<T>((await rows(sql, params))[0]);
    },
    update: async (id, patch) => {
      const key = assertId(id);
      const fields = Object.entries(cleanFields(patch));
      if (fields.length === 0) return findById(key);
      // Patch in SQL, field by field, so concurrent updates and several updates in one batch
      // keep each other's fields. json(?) stores the value as JSON, null included.
      const sets = fields.map(([f]) => `${pathOf(f)}, json(?)`).join(", ");
      const params = [...fields.map(([, v]) => JSON.stringify(v)), key];
      const sql = `update ${t} set doc = json_set(doc, ${sets}) where id = ?`;
      if (queue) {
        const current = await findById(key);
        await exec(sql, params);
        return current
          ? ({ ...current, ...Object.fromEntries(fields), id: current.id } as T)
          : null;
      }
      return conflicts(async () => parse<T>((await rows(`${sql} returning doc`, params))[0]));
    },
    remove: async (id) => {
      const key = assertId(id);
      if (queue) {
        const existed = (await findById(key)) !== null;
        queue.push(d1.prepare(`delete from ${t} where id = ?`).bind(key));
        return existed;
      }
      return (await rows(`delete from ${t} where id = ? returning id as doc`, [key])).length === 1;
    },
  };
};

/**
 * A Db over a D1 binding. D1 has no interactive transactions: a transaction queues its writes
 * and runs them as one `batch()`, which D1 applies atomically. Reads inside a transaction see
 * the data from before it, including the transaction's own writes being absent.
 * @param d1 The binding.
 * @param queue The open transaction's writes, when this handle belongs to one.
 */
export const d1Db = (d1: D1Like, queue?: Queue): Db => ({
  repo: (collection) => repoFor(d1, collection, queue),
  transaction: async (work) => {
    if (queue) return work(d1Db(d1, queue));
    const writes: Queue = [];
    const result = await work(d1Db(d1, writes));
    if (writes.length > 0) await conflicts(() => d1.batch(writes));
    return result;
  },
  ping: async () => {
    await d1.prepare("select 1").run();
  },
  close: async () => {},
});

/**
 * Create each collection's table and its declared indexes. Index failures (say, duplicates
 * blocking a unique index) are reported, never thrown. Unique indexes ignore documents where
 * a field is missing or null, as on Postgres and MongoDB.
 * @param d1 The binding.
 * @param collections Collections to create.
 * @param onError Report hook.
 */
export const ensureSchema = async (
  d1: D1Like,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
): Promise<void> => {
  for (const collection of collections) {
    const name = assertName(collection.name);
    await d1
      .prepare(`create table if not exists ${table(name)} (id text primary key, doc text not null)`)
      .run();
    for (const index of collection.indexes ?? []) {
      const fields = index.fields.map(assertName);
      if (index.sort) {
        const [f = ""] = fields;
        const named = indexName(name, [f, "id"]);
        await d1
          .prepare(`create index if not exists "${named}" on ${table(name)} (${sortKey(f)}, id)`)
          .run()
          .catch(onError);
        continue;
      }
      // Unique keys carry the JSON type too: json_extract makes true and 1 equal.
      const columns = fields
        .map((f) =>
          index.unique
            ? `json_extract(doc, ${pathOf(f)}), json_type(doc, ${pathOf(f)})`
            : `json_extract(doc, ${pathOf(f)})`,
        )
        .join(", ");
      const partial = index.unique
        ? ` where ${fields
            .map((f) => `json_type(doc, ${pathOf(f)}) in ('text','integer','real','true','false')`)
            .join(" and ")}`
        : "";
      // Older versions built an untyped unique index under the plain name; it made true and 1 equal.
      if (index.unique)
        await d1
          .prepare(`drop index if exists "${indexName(name, fields)}"`)
          .run()
          .catch(onError);
      await d1
        .prepare(
          `create ${index.unique ? "unique " : ""}index if not exists "${indexName(name, fields, index.unique)}" on ${table(name)} (${columns})${partial}`,
        )
        .run()
        .catch(onError);
    }
  }
};

/**
 * Create tables and indexes and return the handle. D1 needs no connection: the binding is it.
 * @param _url Unused on D1; kept so every adapter has the same signature.
 * @param collections Collections to create.
 * @param onError Index build failures.
 * @param d1 The DB binding; the Worker's by default.
 */
export const connectDb = async (
  _url: string,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
  d1: D1Like = d1Binding(),
): Promise<Db> => {
  await ensureSchema(d1, collections, onError);
  return d1Db(d1);
};

/**
 * better-auth's database: the D1 binding itself. better-auth wraps it in its D1 Kysely dialect.
 * @param _url Unused on D1.
 * @param d1 The DB binding; the Worker's by default.
 */
export const authDatabase = (
  _url: string,
  d1: D1Like = d1Binding(),
): BetterAuthOptions["database"] => d1 as unknown as BetterAuthOptions["database"];

/**
 * Create or extend better-auth's tables. A first failure (two instances racing) is reported at
 * warn and run once more; a second failure is thrown.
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
