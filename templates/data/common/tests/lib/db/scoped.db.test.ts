/**
 * @file scoped.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A workspace's repo sees and changes only that workspace's rows, whatever id or orgId a caller passes.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { scopedRepo } from "@/lib/db/scoped";
import { type Db, defineOrgCollection } from "@/lib/db/types";
import { openTestDb } from "../../_helpers/test-db";

type Thing = { id: string; orgId: string; name: string };
const things = defineOrgCollection<Thing>("test_things");

let db: Db;
beforeEach(async () => {
  db = await openTestDb([things as never]);
});

describe("scopedRepo", () => {
  test("each workspace reads only its own rows", async () => {
    const a = scopedRepo(db, things, "org-a");
    const b = scopedRepo(db, things, "org-b");
    const mine = await a.insert({ name: "a1" });
    await b.insert({ name: "b1" });
    expect((await a.findMany()).items.map((t) => t.name)).toEqual(["a1"]);
    expect(await b.findById(mine.id)).toBeNull();
    expect(await b.findOne({ name: "a1" })).toBeNull();
  });

  test("lists and totals count only the workspace's rows, whatever orgId is passed", async () => {
    const a = scopedRepo(db, things, "org-a");
    const b = scopedRepo(db, things, "org-b");
    await a.insert({ name: "shared a" });
    await b.insert({ name: "shared b" });
    const options = {
      where: { orgId: "org-b" },
      search: { text: "shared", fields: ["name" as const] },
    };
    const page = await a.findPage(options);
    expect(page.total).toBe(1);
    expect(page.rows.map((t) => t.name)).toEqual(["shared a"]);
    expect((await a.findCursorPage(options)).rows.map((t) => t.name)).toEqual(["shared a"]);
  });

  test("a sort index takes one field and cannot be unique", () => {
    expect(() => defineOrgCollection("x", [{ fields: ["a", "b"], sort: true }])).toThrow("sort");
    expect(() => defineOrgCollection("x", [{ fields: ["a"], sort: true, unique: true }])).toThrow(
      "sort",
    );
  });

  test("another workspace cannot change or remove a row by its id", async () => {
    const a = scopedRepo(db, things, "org-a");
    const b = scopedRepo(db, things, "org-b");
    const mine = await a.insert({ name: "a1" });
    expect(await b.update(mine.id, { name: "hacked" })).toBeNull();
    expect(await b.remove(mine.id)).toBe(false);
    expect((await a.findById(mine.id))?.name).toBe("a1");
  });

  test("an orgId in the data cannot write into or move to another workspace", async () => {
    const a = scopedRepo(db, things, "org-a");
    const row = await a.insert({ name: "x", orgId: "org-b" } as never);
    expect(row.orgId).toBe("org-a");
    const moved = await a.update(row.id, { orgId: "org-b" } as never);
    expect(moved?.orgId).toBe("org-a");
  });
});
