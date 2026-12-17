/**
 * @file audit-log.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Audit entries record actor, action, target and time, and list newest first.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { listAudit, recordAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { openTestDb } from "../../../_helpers/test-db";

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

describe("audit log", () => {
  test("fills defaults and the time", async () => {
    const entry = await recordAudit(
      db,
      {
        actorKind: "user",
        actorId: "u1",
        action: "project.update",
        targetType: "project",
        targetId: "p1",
      },
      new Date("2026-01-02T03:04:05.000Z"),
    );
    expect(entry).toMatchObject({
      before: null,
      after: null,
      metadata: {},
      at: "2026-01-02T03:04:05.000Z",
    });
  });

  test("lists newest first, filtered by actor or target", async () => {
    const base = { actorKind: "user" as const, targetType: "project", targetId: "p1" };
    await recordAudit(db, { ...base, actorId: "u1", action: "a.one" });
    await recordAudit(db, { ...base, actorId: "u2", action: "a.two" });
    await recordAudit(db, { ...base, actorId: "u1", action: "a.three", targetId: "p2" });
    expect((await listAudit(db)).items.map((e) => e.action)).toEqual(["a.three", "a.two", "a.one"]);
    expect((await listAudit(db, { actorId: "u1" })).items.map((e) => e.action)).toEqual([
      "a.three",
      "a.one",
    ]);
    expect((await listAudit(db, { targetType: "project", targetId: "p1" })).items).toHaveLength(2);
  });

  test("an entry written in a rolled-back transaction is gone too", async () => {
    await expect(
      db.transaction(async (tx) => {
        await recordAudit(tx, {
          actorKind: "system",
          actorId: null,
          action: "x",
          targetType: "t",
          targetId: null,
        });
        throw new Error("abort");
      }),
    ).rejects.toThrow("abort");
    expect((await listAudit(db)).items).toHaveLength(0);
  });
});
