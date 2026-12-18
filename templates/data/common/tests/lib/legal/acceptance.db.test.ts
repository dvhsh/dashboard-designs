/**
 * @file acceptance.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Terms acceptance: someone who never accepted, or accepted an older version, must accept; accepting the current one clears it.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/types";
import { acceptTerms, needsAcceptance } from "@/lib/legal/acceptance";
import { openTestDb } from "../../_helpers/test-db";

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

test("never accepted, accepted an old version, accepted this one", async () => {
  expect(await needsAcceptance("ana", { db, version: "2026-01-01" })).toBe(true);
  await acceptTerms("ana", { db, version: "2026-01-01" });
  expect(await needsAcceptance("ana", { db, version: "2026-01-01" })).toBe(false);
  expect(await needsAcceptance("ana", { db, version: "2026-06-01" })).toBe(true);
  await acceptTerms("ana", { db, version: "2026-06-01" });
  expect(await needsAcceptance("ana", { db, version: "2026-06-01" })).toBe(false);
});
