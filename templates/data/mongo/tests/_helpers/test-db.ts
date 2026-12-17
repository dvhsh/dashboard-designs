/**
 * @file test-db.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A clean database per test file on the run's shared in-memory replica set (see global-setup.ts).
 * @whererun [SERVER]
 */

import { createHash } from "node:crypto";
import { MongoClient } from "mongodb";
import { afterAll, expect, inject } from "vitest";
import { connectDb } from "@/lib/db/adapter";
import { COLLECTIONS } from "@/lib/db/collections";
import type { Collection, Db, Doc } from "@/lib/db/types";

let raw: MongoClient | undefined;
const handles: Db[] = [];
const names = new Set<string>();

/** Differs per run, so a database left by an earlier run is never reused. */
const RUN = crypto.randomUUID().slice(0, 8);

/**
 * The database for a test file. Files run in parallel on one server, so each gets its own. The
 * name comes from the file's path, not the module, so it holds even when files share this module
 * (`isolate: false`). At most 38 bytes; MongoDB allows 63.
 * @param testPath The test file; the running one by default.
 * @throws Error outside a test file.
 */
export const testDbName = (testPath: string = expect.getState().testPath ?? ""): string => {
  // Outside a test file every caller would share one database: refuse instead.
  if (!testPath) throw new Error("testDbName needs a test file: call it inside a test or hook.");
  return `test_${createHash("sha256").update(testPath).digest("hex").slice(0, 24)}_${RUN}`;
};

// Runs after the file that first loaded this module; with isolate off, later files' leftovers go
// when the shared server stops (global-setup.ts).
afterAll(async () => {
  await Promise.all(handles.splice(0).map((db) => db.close()));
  for (const name of names) await raw?.db(name).dropDatabase();
  names.clear();
  await raw?.close();
  raw = undefined;
});

/** The shared server's URL with this file's database name. */
export const testDbUrl = async (): Promise<string> =>
  inject("mongoUrl").replace(/\/(\?|$)/, `/${testDbName()}$1`);

/**
 * An empty Db with the app's collections and any extra ones.
 * @param extra Collections a test needs beyond the app's.
 */
export const openTestDb = async (extra: Collection<Doc>[] = []): Promise<Db> => {
  const url = await testDbUrl();
  raw ??= await new MongoClient(url).connect();
  const name = testDbName();
  names.add(name);
  const all = [...COLLECTIONS, ...extra];
  for (const c of all) await raw.db(name).collection(c.name).deleteMany({});
  const db = await connectDb(url, all, (error) => {
    throw error;
  });
  handles.push(db);
  return db;
};
