/**
 * @file test-db.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A clean database per test file on the run's shared in-memory replica set (see global-setup.ts).
 * @whererun [SERVER]
 */

import { MongoClient } from "mongodb";
import { afterAll, inject } from "vitest";
import { connectDb } from "@/lib/db/adapter";
import { COLLECTIONS } from "@/lib/db/collections";
import type { Collection, Db, Doc } from "@/lib/db/types";

let raw: MongoClient | undefined;
const handles: Db[] = [];

/** Files run in parallel on one server: each gets its own database. */
const DB_NAME = `test_${crypto.randomUUID().slice(0, 8)}`;

afterAll(async () => {
  await Promise.all(handles.map((db) => db.close()));
  await raw?.db(DB_NAME).dropDatabase();
  await raw?.close();
});

/** The shared server's URL with this file's database name. */
export const testDbUrl = async (): Promise<string> =>
  inject("mongoUrl").replace(/\/(\?|$)/, `/${DB_NAME}$1`);

/**
 * An empty Db with the app's collections and any extra ones.
 * @param extra Collections a test needs beyond the app's.
 */
export const openTestDb = async (extra: Collection<Doc>[] = []): Promise<Db> => {
  const url = await testDbUrl();
  raw ??= await new MongoClient(url).connect();
  const all = [...COLLECTIONS, ...extra];
  for (const c of all) await raw.db(DB_NAME).collection(c.name).deleteMany({});
  const db = await connectDb(url, all, (error) => {
    throw error;
  });
  handles.push(db);
  return db;
};
