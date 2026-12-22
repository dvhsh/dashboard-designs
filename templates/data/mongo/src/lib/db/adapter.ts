/**
 * @file adapter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description MongoDB adapter for the repository interface. The only file that imports the driver.
 * @whererun [SERVER]
 */

import type { BetterAuthOptions } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import {
  type ClientSession,
  type Filter,
  MongoClient,
  MongoError,
  MongoServerError,
} from "mongodb";
import {
  type CleanList,
  clampPage,
  cleanList,
  type Seek,
  seekOf,
  toCursorPage,
} from "@/lib/db/list";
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
  type Where,
} from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { newId } from "@/utils/id";

/** What Mongo stores: the id lives in `_id`. */
type Stored = { _id: string } & Record<string, unknown>;

const DUPLICATE_KEY = 11000;
const WRITE_CONFLICT = 112;

/**
 * Write conflicts and transient transaction errors are worth another attempt.
 * @param error Anything thrown in a transaction.
 */
export const isTransient = (error: unknown): boolean =>
  error instanceof MongoError &&
  (error.code === WRITE_CONFLICT || error.hasErrorLabel("TransientTransactionError"));

const toDoc = <T extends Doc>(stored: Stored | null): T | null => {
  if (!stored) return null;
  const { _id, ...rest } = stored;
  return { id: _id, ...rest } as T;
};

/**
 * A Mongo filter from an untrusted `where`. cleanWhere refuses operators, dotted paths and
 * non-scalar values; every value is then compared with `$eq`, so nothing reaches the query
 * as an operator. `null` matches a null or missing field, as on Postgres.
 */
const toFilter = (where: Record<string, unknown> = {}): Filter<Stored> =>
  Object.fromEntries(
    Object.entries(cleanWhere(where)).map(([key, value]) => [
      key === "id" ? "_id" : key,
      { $eq: value },
    ]),
  ) as Filter<Stored>;

/** The stored name of a field: the id lives in `_id`. */
const stored = (field: string): string => (field === "id" ? "_id" : field);

/** A list's filter, ranges and search. The text is escaped, so it is never read as a pattern. */
const listFilter = ({ where, bounds, search }: CleanList): Record<string, unknown>[] => {
  const clauses: Record<string, unknown>[] = [
    toFilter(where),
    ...bounds.map((b) => ({ [stored(b.field)]: { [`$${b.op}`]: b.value } })),
  ];
  if (search) {
    const $regex = search.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    clauses.push({ $or: search.fields.map((f) => ({ [stored(f)]: { $regex, $options: "i" } })) });
  }
  return clauses;
};

/** The rows past a cursor. `$gt` and `$lt` never match null, so nulls (first in order) are added by hand. */
const pastFilter = (
  from: NonNullable<Seek["from"]>,
  sortBy: string,
  desc: boolean,
): Record<string, unknown> => {
  const op = desc ? "$lt" : "$gt";
  const id = { _id: { [op]: from.id } };
  if (sortBy === "id") return id;
  const ties = { [sortBy]: { $eq: from.v }, ...id };
  if (from.v === null) return desc ? ties : { $or: [ties, { [sortBy]: { $ne: null } }] };
  const past = [{ [sortBy]: { [op]: from.v } }, ties];
  return { $or: desc ? [...past, { [sortBy]: { $eq: null } }] : past };
};

const sortOf = (sortBy: string, desc: boolean): Record<string, 1 | -1> => {
  const dir = desc ? -1 : 1;
  return sortBy === "id" ? { _id: dir } : { [sortBy]: dir, _id: dir };
};

/** Duplicate keys surface as CONFLICT; everything else is rethrown as-is. */
const conflicts = async <R>(run: () => Promise<R>): Promise<R> => {
  try {
    return await run();
  } catch (error) {
    if (error instanceof MongoServerError && error.code === DUPLICATE_KEY)
      throw new AppError("CONFLICT", "account.errors.exists");
    throw error;
  }
};

const repoFor = <T extends Doc>(
  client: MongoClient,
  dbName: string,
  collection: Collection<T>,
  session?: ClientSession,
): Repo<T> => {
  const col = client.db(dbName).collection<Stored>(collection.name);
  const opts = { session };
  return {
    findById: async (id) => toDoc<T>(await col.findOne({ _id: assertId(id) }, opts)),
    findOne: async (where: Where<T>) => toDoc<T>(await col.findOne(toFilter(where), opts)),
    findMany: async ({
      where,
      limit,
      after,
      order = "asc",
      sortBy,
      atMost,
    }: FindManyOptions<T> = {}) => {
      const size = pageSize(limit);
      const filter = toFilter(where);
      if (sortBy !== undefined || atMost !== undefined) {
        const bounds = Object.fromEntries(
          Object.entries(cleanWhere(atMost ?? {})).map(([k, v]) => [k, { $lte: v }]),
        );
        const dir = order === "asc" ? 1 : -1;
        const rows = await col
          .find({ $and: [filter, bounds] } as Filter<Stored>, opts)
          .sort(sortBy === undefined ? { _id: dir } : { [assertName(sortBy)]: dir, _id: dir })
          .limit(size)
          .toArray();
        return { items: rows.map((row) => toDoc<T>(row) as T), next: null };
      }
      const cursor =
        after === undefined ? {} : { _id: { [order === "asc" ? "$gt" : "$lt"]: assertId(after) } };
      const rows = await col
        .find({ $and: [filter, cursor] } as Filter<Stored>, opts)
        .sort({ _id: order === "asc" ? 1 : -1 })
        .limit(size + 1)
        .toArray();
      const items = rows.slice(0, size).map((row) => toDoc<T>(row) as T);
      return { items, next: rows.length > size ? (items.at(-1)?.id ?? null) : null };
    },
    findPage: async ({ page, ...options }: OffsetPageOptions<T> = {}) => {
      const list = cleanList(options);
      const filter = { $and: listFilter(list) } as Filter<Stored>;
      const total = await col.countDocuments(filter, opts);
      const at = clampPage(page, total, list.size);
      const found = await col
        .find(filter, opts)
        .sort(sortOf(list.sortBy, list.desc))
        .skip((at - 1) * list.size)
        .limit(list.size)
        .toArray();
      return { rows: found.map((row) => toDoc<T>(row) as T), total, page: at, size: list.size };
    },
    findCursorPage: async ({ after, before, ...options }: CursorPageOptions<T> = {}) => {
      const list = cleanList(options);
      const seek = seekOf({ after, before });
      const desc = list.desc !== seek.back;
      const clauses = listFilter(list);
      if (seek.from) clauses.push(pastFilter(seek.from, list.sortBy, desc));
      const found = await col
        .find({ $and: clauses } as Filter<Stored>, opts)
        .sort(sortOf(list.sortBy, desc))
        .limit(list.size + 1)
        .toArray();
      return toCursorPage(
        found.map((row) => toDoc<T>(row) as T),
        list,
        seek,
      );
    },
    insert: (input) =>
      conflicts(async () => {
        const id = input.id === undefined ? newId() : assertId(input.id);
        const fields = cleanFields(input);
        await col.insertOne({ ...fields, _id: id }, opts);
        return { ...fields, id } as T;
      }),
    updateMany: (where, patch) =>
      conflicts(async () => {
        const fields = cleanFields(patch);
        if (Object.keys(fields).length === 0) return 0;
        return (await col.updateMany(toFilter(where), { $set: fields }, opts)).modifiedCount;
      }),
    updateIf: (id, expect, patch) =>
      conflicts(async () => {
        const fields = cleanFields(patch);
        const filter = { ...toFilter(expect), _id: assertId(id) } as Filter<Stored>;
        // An empty $set is an error in MongoDB: with nothing to change, just check the match.
        if (Object.keys(fields).length === 0) return toDoc<T>(await col.findOne(filter, opts));
        const updated = await col.findOneAndUpdate(
          filter,
          { $set: fields },
          { ...opts, returnDocument: "after" },
        );
        return toDoc<T>(updated);
      }),
    update: (id, patch) =>
      conflicts(async () => {
        const fields = cleanFields(patch);
        // An empty $set is an error in MongoDB; an empty patch changes nothing.
        if (Object.keys(fields).length === 0)
          return toDoc<T>(await col.findOne({ _id: assertId(id) }, opts));
        const updated = await col.findOneAndUpdate(
          { _id: assertId(id) },
          { $set: fields },
          { ...opts, returnDocument: "after" },
        );
        return toDoc<T>(updated);
      }),
    remove: async (id) => (await col.deleteOne({ _id: assertId(id) }, opts)).deletedCount === 1,
  };
};

const handle = (client: MongoClient, dbName: string, session?: ClientSession): Db => ({
  repo: (collection) => repoFor(client, dbName, collection, session),
  // Not the driver's withTransaction: it re-runs work for up to 120s, and a write error
  // (CONFLICT) aborts a MongoDB transaction, so a swallowed CONFLICT would loop. Bounded retry.
  transaction: async (work) => {
    if (session) return work(handle(client, dbName, session));
    const s = client.startSession();
    try {
      return await withRetry(
        async () => {
          s.startTransaction();
          try {
            const result = await work(handle(client, dbName, s));
            await s.commitTransaction();
            return result;
          } catch (error) {
            if (s.inTransaction()) await s.abortTransaction();
            throw error;
          }
        },
        { retryable: isTransient },
      );
    } finally {
      await s.endSession();
    }
  },
  ping: async () => {
    await client.db(dbName).command({ ping: 1 });
  },
  close: () => client.close(),
});

/**
 * Build every collection's indexes. A failure is reported, never thrown: start-up goes on.
 * @param client Connected client.
 * @param dbName Database name.
 * @param collections Collections to index.
 * @param onError Report hook.
 */
const ensureIndexes = async (
  client: MongoClient,
  dbName: string,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
): Promise<void> => {
  const db = client.db(dbName);
  await Promise.all(
    collections.flatMap((collection) =>
      (collection.indexes ?? []).map((index) => {
        // A sort index ends in the id, the tie-breaker lists order by.
        const keys = index.sort ? [...index.fields, "_id"] : index.fields;
        return db
          .collection(collection.name)
          .createIndex(Object.fromEntries(keys.map((f) => [f, 1])), {
            unique: index.unique ?? false,
            name: `${collection.name}_${keys.join("_")}`,
            // Unique ignores documents where a field is missing or null, as on Postgres.
            ...(index.unique
              ? {
                  partialFilterExpression: Object.fromEntries(
                    index.fields.map((f) => [f, { $type: ["string", "number", "bool", "date"] }]),
                  ),
                }
              : {}),
          })
          .catch(onError);
      }),
    ),
  );
};

/** The database name from the URL path; "app" when there is none. */
const dbNameOf = (url: string): string => new URL(url).pathname.slice(1) || "app";

/**
 * Connect, build indexes and return the handle. The database name comes from the URL path.
 * Index builds are awaited so unique constraints hold from the first request; builds that
 * fail are reported through `onError` and start-up goes on.
 * Transactions need a replica set (Atlas, or `--replSet` locally).
 * @param url MongoDB connection string, e.g. mongodb://localhost:27017/app.
 * @param collections Collections whose indexes to build.
 * @param onError Index build failures.
 */
export const connectDb = async (
  url: string,
  collections: Collection<Doc>[],
  onError: (error: unknown) => void,
): Promise<Db> => {
  const dbName = dbNameOf(url);
  const client = new MongoClient(url, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
  } catch (error) {
    await client.close();
    throw error;
  }
  await ensureIndexes(client, dbName, collections, onError);
  return handle(client, dbName);
};

/**
 * better-auth's database: its own small client on the same database. The driver connects on
 * first use. Passing the client lets better-auth use transactions (replica set required).
 * @param url MongoDB connection string.
 */
export const authDatabase = (url: string): BetterAuthOptions["database"] => {
  const client = new MongoClient(url, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 });
  return mongodbAdapter(client.db(dbNameOf(url)), { client });
};

/**
 * MongoDB collections need no schema, so there is nothing to migrate.
 * @param _options The auth instance's options; unused here, kept so both adapters match.
 * @param _deps Unused here, kept so both adapters match.
 */
export const migrateAuth = async (
  _options: BetterAuthOptions,
  _deps?: MigrateAuthDeps,
): Promise<void> => {};
