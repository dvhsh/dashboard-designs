/**
 * @file types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The database-agnostic repository interface. Feature code uses only these types.
 * @whererun [SERVER]
 */

import type { CursorPage, OffsetPage } from "@/lib/data-views/paging";
import { AppError } from "@/lib/errors";

/** JSON values. Documents hold JSON only: dates are ISO strings, so both adapters store them the same way. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Every stored document has a string id (a UUIDv7 unless the caller sets one). */
export type Doc = { id: string } & { [key: string]: Json };

/**
 * An index on top-level fields. Unique indexes ignore documents where the fields are missing
 * or null. Postgres compares indexed values as text, so keep a field's type consistent.
 * `sort` is for one field that lists are sorted by (findPage, findCursorPage, `sortBy`): it orders
 * by the value, numbers as numbers, then by id.
 */
export type IndexDef = { fields: string[]; unique?: boolean; sort?: boolean };

/** A named collection (Mongo) or table (Postgres) and its indexes. */
export type Collection<T extends Doc> = {
  name: string;
  indexes?: IndexDef[];
  /** "org": rows belong to a workspace and are reached only through scopedRepo. */
  scope?: "org";
  /** Type marker only; never read. */
  readonly __doc?: T;
};

/** Values a filter may compare against. */
export type Scalar = string | number | boolean | null;

/**
 * Equality filter on top-level scalar fields. `null` matches a null or missing field;
 * `undefined` is ignored. Filtering on array or object fields is not supported: the adapters
 * would disagree (Mongo matches array members, Postgres does not).
 */
export type Where<T extends Doc> = { [K in keyof T]?: Extract<T[K], Scalar> | undefined };

/** Cursor paging options. Order is by id, which is time-ordered for UUIDv7 ids. */
export type FindManyOptions<T extends Doc> = {
  where?: Where<T>;
  /** 1 to 200. Default 50. */
  limit?: number;
  /** The `next` cursor from the previous page. */
  after?: string;
  order?: "asc" | "desc";
  /**
   * Order by this field instead of the id (one page: `after` is ignored, and `next` is null).
   * Pair with a `sort` index on the field. Null and missing come first when ascending.
   */
  sortBy?: string;
  /** Upper bounds, inclusive: `{ runAt: now }` keeps rows whose runAt is at most now. */
  atMost?: Record<string, Scalar>;
};

/** What a list page may ask for, on top of its page. */
export type ListOptions<T extends Doc> = {
  where?: Where<T>;
  /**
   * Rows where any of `fields` contains the text, ignoring case (on D1, only for ASCII letters).
   * Blank text matches everything. It reads every row the other filters leave.
   */
  search?: { text: string; fields: readonly (keyof T & string)[] };
  /** From `gte`, up to but not including `lt`. Strings compare by their bytes, so ISO dates work. */
  range?: { [K in keyof T]?: { gte?: string | number; lt?: string | number } };
  /**
   * Order by this field, then by id. Default: id. Numbers sort as numbers; null and missing come
   * first when ascending. Keep the field to one type: the databases order mixed types differently.
   */
  sortBy?: keyof T & string;
  order?: "asc" | "desc";
  /** 1 to MAX_PAGE_SIZE. Default PAGE_SIZE. */
  limit?: number;
};

/** A numbered page. One past the end reads the last page. */
export type OffsetPageOptions<T extends Doc> = ListOptions<T> & { page?: number };

/** A keyset page. `after` and `before` are the cursors of the previous answer; a bad one reads the first page. */
export type CursorPageOptions<T extends Doc> = ListOptions<T> & { after?: string; before?: string };

/** One page of results. `next` is null on the last page. */
export type Page<T> = { items: T[]; next: string | null };

/** CRUD on one collection. A duplicate unique key throws AppError CONFLICT. */
export type Repo<T extends Doc> = {
  findById: (id: string) => Promise<T | null>;
  findOne: (where: Where<T>) => Promise<T | null>;
  findMany: (options?: FindManyOptions<T>) => Promise<Page<T>>;
  /** A numbered page and the total of matching rows. Deep pages get slower. */
  findPage: (options?: OffsetPageOptions<T>) => Promise<OffsetPage<T>>;
  /** A page next to a cursor, with no total. Deep pages stay fast on a `sort` index. */
  findCursorPage: (options?: CursorPageOptions<T>) => Promise<CursorPage<T>>;
  insert: (doc: Omit<T, "id"> & { id?: string }) => Promise<T>;
  /** Shallow merge of top-level fields. Returns the updated document, or null when missing. */
  update: (id: string, patch: Partial<Omit<T, "id">>) => Promise<T | null>;
  /**
   * Updates only while the row still matches `expect`, in one step: a claim two workers race for
   * is won by one. Null when nothing matched.
   */
  updateIf: (id: string, expect: Where<T>, patch: Partial<Omit<T, "id">>) => Promise<T | null>;
  /** Applies `patch` to every row matching `where` in one statement. Returns how many changed. */
  updateMany: (where: Where<T>, patch: Partial<Omit<T, "id">>) => Promise<number>;
  /** True when a document was removed. */
  remove: (id: string) => Promise<boolean>;
};

/** A database handle. Swapping Mongo for Postgres swaps the adapter, never this. */
export type Db = {
  repo: <T extends Doc>(collection: Collection<T>) => Repo<T>;
  /**
   * Run `work` atomically. Repos taken from the `tx` handle join the transaction.
   * Write conflicts are retried with jitter, so `work` may run more than once: keep side effects out.
   */
  transaction: <R>(work: (tx: Db) => Promise<R>) => Promise<R>;
  ping: () => Promise<void>;
  close: () => Promise<void>;
};

/** Paging bounds shared by both adapters. */
export const PAGE = { default: 50, max: 200 } as const;

/**
 * Clamp a requested page size.
 * @param limit Requested size.
 */
export const pageSize = (limit: number | undefined): number =>
  Math.min(PAGE.max, Math.max(1, Math.trunc(limit ?? PAGE.default)));

/**
 * Collection and field names go into queries as identifiers, so only plain names are allowed.
 * @param name A collection or field name.
 * @throws Error on anything but letters, digits and underscores.
 */
export const assertName = (name: string): string => {
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(name)) throw new Error(`Invalid db name: ${name}`);
  return name;
};

const isScalar = (value: unknown): value is Scalar =>
  value === null || ["string", "number", "boolean"].includes(typeof value);

const invalid = (message: string): AppError => new AppError("VALIDATION", message);

/** A plain field name, and never Mongo's reserved `_id`. */
export const assertField = (key: string): string => {
  if (key === "_id" || !/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(key))
    throw invalid(`Invalid field name: ${key}`);
  return key;
};

/**
 * Validate a filter that may come from request input: plain keys, scalar values, undefined dropped.
 * Both adapters call this, so operator injection (`{ $ne: null }`) is refused everywhere.
 * @param where Untrusted filter.
 * @throws AppError VALIDATION on operators, dotted paths, objects or arrays.
 */
export const cleanWhere = (where: Record<string, unknown> = {}): Record<string, Scalar> => {
  const clean: Record<string, Scalar> = {};
  for (const [key, value] of Object.entries(where)) {
    if (value === undefined) continue;
    assertField(key);
    if (!isScalar(value))
      throw invalid(`Filter on ${key} must be a string, number, boolean or null`);
    clean[key] = value;
  }
  return clean;
};

/**
 * Validate the fields of an insert or update: plain top-level keys, undefined and `id` dropped.
 * @param fields Untrusted fields.
 * @throws AppError VALIDATION on a bad key or `_id`.
 */
export const cleanFields = (fields: Record<string, unknown>): Record<string, Json> => {
  const clean: Record<string, Json> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || key === "id") continue;
    clean[assertField(key)] = value as Json;
  }
  return clean;
};

/**
 * An id must be a non-empty string; anything else (say `{ $gt: "" }` from a JSON body) is refused.
 * @param id Untrusted id.
 */
export const assertId = (id: unknown): string => {
  if (typeof id !== "string" || id.length === 0) throw invalid("Invalid id");
  return id;
};

/**
 * Define a collection. Register it in `collections/index.ts` so its indexes are built at start-up.
 * @param name Collection name.
 * @param indexes Indexes on top-level fields.
 */
export const defineCollection = <T extends Doc>(
  name: string,
  indexes: IndexDef[] = [],
): Collection<T> => {
  assertName(name);
  for (const index of indexes) {
    index.fields.forEach(assertName);
    if (index.sort && (index.unique || index.fields.length !== 1))
      throw new Error(`A sort index on ${name} takes one field and cannot be unique`);
  }
  return { name, indexes };
};

/**
 * A collection whose rows belong to a workspace. Read and write it only through scopedRepo
 * (src/lib/db/scoped.ts); the tenant-scope architecture rule fails any other `.repo(` on it.
 * @param name Table or collection name.
 * @param indexes Extra indexes; one on `orgId` is added.
 */
export const defineOrgCollection = <T extends Doc & { orgId: string }>(
  name: string,
  indexes: IndexDef[] = [],
): Collection<T> => ({
  ...defineCollection<T>(name, [{ fields: ["orgId"] }, ...indexes]),
  scope: "org",
});

/** What migrateAuth talks to; the defaults are the adapter's. Injectable for tests. */
export type MigrateAuthDeps = {
  /** One migration run. */
  migrate?: () => Promise<void>;
  /** Where a first, retried failure goes. */
  report?: (level: "warn", error: unknown, context: Record<string, unknown>) => void;
};
