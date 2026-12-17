/**
 * @file adapter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description MongoDB adapter for the repository interface. The only file that imports the driver.
 * @whererun [SERVER]
 */

import { type ClientSession, type Filter, MongoClient, MongoServerError } from "mongodb";
import {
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

/** What Mongo stores: the id lives in `_id`. */
type Stored = { _id: string } & Record<string, unknown>;

const DUPLICATE_KEY = 11000;

const toDoc = <T extends Doc>(stored: Stored | null): T | null => {
  if (!stored) return null;
  const { _id, ...rest } = stored;
  return { id: _id, ...rest } as T;
};

const toFilter = (where: Record<string, unknown> = {}): Filter<Stored> => {
  const { id, ...rest } = where;
  return (id === undefined ? rest : { _id: id, ...rest }) as Filter<Stored>;
};

/** Duplicate keys surface as CONFLICT; everything else is rethrown as-is. */
const conflicts = async <R>(run: () => Promise<R>): Promise<R> => {
  try {
    return await run();
  } catch (error) {
    if (error instanceof MongoServerError && error.code === DUPLICATE_KEY)
      throw new AppError("CONFLICT", "That already exists.");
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
    findById: async (id) => toDoc<T>(await col.findOne({ _id: id }, opts)),
    findOne: async (where: Where<T>) => toDoc<T>(await col.findOne(toFilter(where), opts)),
    findMany: async ({ where, limit, after, order = "asc" }: FindManyOptions<T> = {}) => {
      const size = pageSize(limit);
      const filter = toFilter(where);
      const cursor =
        after === undefined ? {} : { _id: { [order === "asc" ? "$gt" : "$lt"]: after } };
      const rows = await col
        .find({ $and: [filter, cursor] } as Filter<Stored>, opts)
        .sort({ _id: order === "asc" ? 1 : -1 })
        .limit(size + 1)
        .toArray();
      const items = rows.slice(0, size).map((row) => toDoc<T>(row) as T);
      return { items, next: rows.length > size ? (items.at(-1)?.id ?? null) : null };
    },
    insert: (input) =>
      conflicts(async () => {
        const { id = newId(), ...rest } = input as { id?: string } & Record<string, unknown>;
        await col.insertOne({ _id: id, ...rest }, opts);
        return { id, ...rest } as T;
      }),
    update: (id, patch) =>
      conflicts(async () => {
        const { id: _ignored, ...fields } = patch as Record<string, unknown>;
        const updated = await col.findOneAndUpdate(
          { _id: id },
          { $set: fields },
          { ...opts, returnDocument: "after" },
        );
        return toDoc<T>(updated);
      }),
    remove: async (id) => (await col.deleteOne({ _id: id }, opts)).deletedCount === 1,
  };
};

const handle = (client: MongoClient, dbName: string, session?: ClientSession): Db => ({
  repo: (collection) => repoFor(client, dbName, collection, session),
  // The driver's withTransaction retries transient errors and write conflicts on its own.
  transaction: async (work) =>
    session
      ? work(handle(client, dbName, session))
      : client.withSession((s) => s.withTransaction(() => work(handle(client, dbName, s)))),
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
      (collection.indexes ?? []).map((index) =>
        db
          .collection(collection.name)
          .createIndex(Object.fromEntries(index.fields.map((f) => [f, 1])), {
            unique: index.unique ?? false,
            name: `${collection.name}_${index.fields.join("_")}`,
          })
          .catch(onError),
      ),
    ),
  );
};

/**
 * Connect, build indexes and return the handle. The database name comes from the URL path.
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
  const dbName = new URL(url).pathname.slice(1) || "app";
  const client = new MongoClient(url, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });
  await client.connect();
  await ensureIndexes(client, dbName, collections, onError);
  return handle(client, dbName);
};
