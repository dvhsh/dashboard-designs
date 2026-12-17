/**
 * @file test-db.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description In-memory D1 for tests: Miniflare through wrangler's getPlatformProxy, one per test file.
 * @whererun [SERVER]
 */

import path from "node:path";
import { afterAll } from "vitest";
import { getPlatformProxy } from "wrangler";
import { type D1Like, d1Db, ensureSchema } from "@/lib/db/adapter";
import { COLLECTIONS } from "@/lib/db/collections";
import type { Collection, Db, Doc } from "@/lib/db/types";

type Proxy = Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Like }>>>;
let proxy: Promise<Proxy> | undefined;

afterAll(async () => {
  await (await proxy)?.dispose();
});

/** The test file's D1 binding. Data lives in memory and is gone when the file ends. */
export const testD1 = async (): Promise<D1Like> => {
  proxy ??= getPlatformProxy<{ DB: D1Like }>({
    configPath: path.join(__dirname, "wrangler.test.jsonc"),
    persist: false,
  });
  return (await proxy).env.DB;
};

/**
 * An empty Db with the app's collections and any extra ones.
 * @param extra Collections a test needs beyond the app's.
 */
export const openTestDb = async (extra: Collection<Doc>[] = []): Promise<Db> => {
  const d1 = await testD1();
  const all = [...COLLECTIONS, ...extra];
  await ensureSchema(d1, all, (error) => {
    throw error;
  });
  for (const c of all) await d1.prepare(`delete from "${c.name}"`).run();
  return d1Db(d1);
};
