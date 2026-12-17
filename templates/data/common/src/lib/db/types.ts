/**
 * @file types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The database-agnostic repository interface. Feature code uses only these types.
 * @whererun [SERVER]
 */

/** JSON values. Documents hold JSON only: dates are ISO strings, so both adapters store them the same way. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Every stored document has a string id (a UUIDv7 unless the caller sets one). */
export type Doc = { id: string } & { [key: string]: Json };

/** An index on top-level fields. */
export type IndexDef = { fields: string[]; unique?: boolean };

/** A named collection (Mongo) or table (Postgres) and its indexes. */
export type Collection<T extends Doc> = {
  name: string;
  indexes?: IndexDef[];
  /** Type marker only; never read. */
  readonly __doc?: T;
};

/** Equality filter on top-level fields. */
export type Where<T extends Doc> = Partial<T>;

/** Cursor paging options. Order is by id, which is time-ordered for UUIDv7 ids. */
export type FindManyOptions<T extends Doc> = {
  where?: Where<T>;
  /** 1 to 200. Default 50. */
  limit?: number;
  /** The `next` cursor from the previous page. */
  after?: string;
  order?: "asc" | "desc";
};

/** One page of results. `next` is null on the last page. */
export type Page<T> = { items: T[]; next: string | null };

/** CRUD on one collection. A duplicate unique key throws AppError CONFLICT. */
export type Repo<T extends Doc> = {
  findById: (id: string) => Promise<T | null>;
  findOne: (where: Where<T>) => Promise<T | null>;
  findMany: (options?: FindManyOptions<T>) => Promise<Page<T>>;
  insert: (doc: Omit<T, "id"> & { id?: string }) => Promise<T>;
  /** Shallow merge of top-level fields. Returns the updated document, or null when missing. */
  update: (id: string, patch: Partial<Omit<T, "id">>) => Promise<T | null>;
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
  for (const index of indexes) index.fields.forEach(assertName);
  return { name, indexes };
};
