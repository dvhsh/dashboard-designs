/**
 * @file enqueue.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Enqueuing stores a pending job; a key makes it idempotent while a job with that key is pending; payloads must be JSON.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import { jobs } from "@/lib/db/collections/jobs";
import type { Db } from "@/lib/db/types";
import { enqueue } from "@/lib/jobs/enqueue";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

test("stores a pending job due now, or later when asked", async () => {
  const now = await enqueue("x.run", { a: 1 }, { db, now: () => T0 });
  expect(now).toMatchObject({
    kind: "x.run",
    status: "pending",
    attempts: 0,
    runAt: T0.toISOString(),
  });
  const later = await enqueue(
    "x.run",
    {},
    { db, now: () => T0, runAt: new Date(T0.getTime() + 60_000) },
  );
  expect(later.runAt).toBe("2026-12-17T12:01:00.000Z");
});

test("a key adds nothing while a job with it is pending, and again once it finished", async () => {
  const first = await enqueue("x.run", {}, { db, now: () => T0, key: "k1" });
  const again = await enqueue("x.run", {}, { db, now: () => T0, key: "k1" });
  expect(again.id).toBe(first.id);
  await db.repo(jobs).update(first.id, { status: "done" });
  const fresh = await enqueue("x.run", {}, { db, now: () => T0, key: "k1" });
  expect(fresh.id).not.toBe(first.id);
});

test("a payload that is not JSON is refused", async () => {
  await expect(enqueue("x.run", { when: new Date() } as never, { db })).rejects.toMatchObject({
    code: "VALIDATION",
  });
});
