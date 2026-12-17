/**
 * @file test-db.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A clean in-memory MongoDB replica set (transactions need one) per test file.
 * @whererun [SERVER]
 */

import { MongoClient } from "mongodb";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll } from "vitest";
import { connectDb } from "@/lib/db/adapter";
import { COLLECTIONS } from "@/lib/db/collections";
import type { Collection, Db, Doc } from "@/lib/db/types";

let server: MongoMemoryReplSet | undefined;
let raw: MongoClient | undefined;
const handles: Db[] = [];

// The first start may download mongod and boot a replica set: give it time, outside any test.
beforeAll(async () => {
  await testDbUrl();
}, 120_000);

afterAll(async () => {
  await Promise.all(handles.map((db) => db.close()));
  await raw?.close();
  await server?.stop();
});

/** The in-memory server's URL with a database name. */
export const testDbUrl = async (): Promise<string> => {
  server ??= await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  return `${server.getUri().replace(/\/(\?|$)/, "/test$1")}`;
};

/**
 * An empty Db with the app's collections and any extra ones.
 * @param extra Collections a test needs beyond the app's.
 */
export const openTestDb = async (extra: Collection<Doc>[] = []): Promise<Db> => {
  const url = await testDbUrl();
  raw ??= await new MongoClient(url).connect();
  const all = [...COLLECTIONS, ...extra];
  for (const c of all) await raw.db("test").collection(c.name).deleteMany({});
  const db = await connectDb(url, all, (error) => {
    throw error;
  });
  handles.push(db);
  return db;
};
