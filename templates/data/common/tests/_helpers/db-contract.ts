/**
 * @file db-contract.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Behaviour every database adapter must have. Each adapter's test runs it.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { encodeCursor } from "@/lib/data-views/paging";
import type { Db, Repo } from "@/lib/db/types";
import { defineCollection } from "@/lib/db/types";
import { AppError } from "@/lib/errors";

type Thing = {
  id: string;
  name: string;
  org: string;
  tags: string[];
  note?: string | null;
  code?: string | null;
  amount?: number | null;
};

/** A collection only the contract uses. */
export const things = defineCollection<Thing>("contract_things", [
  { fields: ["name"], unique: true },
  { fields: ["org"] },
  { fields: ["code"], unique: true },
  { fields: ["amount"], sort: true },
]);

/**
 * Run the repository contract.
 * @param open A fresh, empty Db with `things` and the app's collections created.
 */
export const dbContract = (open: () => Promise<Db>): void => {
  describe("repository contract", () => {
    test("insert, then find by id and by field", async () => {
      const db = await open();
      const repo = db.repo(things);
      const made = await repo.insert({ name: "a", org: "o1", tags: ["x"] });
      expect(made.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(await repo.findById(made.id)).toEqual(made);
      expect(await repo.findOne({ org: "o1" })).toEqual(made);
      expect(await repo.findOne({ id: made.id })).toEqual(made);
      expect(await repo.findById("missing")).toBeNull();
      expect(await repo.findOne({ org: "none" })).toBeNull();
    });

    test("a caller-chosen id is kept", async () => {
      const repo = (await open()).repo(things);
      expect((await repo.insert({ id: "fixed", name: "f", org: "o", tags: [] })).id).toBe("fixed");
      expect((await repo.findById("fixed"))?.name).toBe("f");
    });

    test("a duplicate unique field is AppError CONFLICT", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ name: "same", org: "o", tags: [] });
      await expect(repo.insert({ name: "same", org: "o", tags: [] })).rejects.toMatchObject({
        code: "CONFLICT",
      });
      await expect(repo.insert({ name: "same", org: "o", tags: [] })).rejects.toBeInstanceOf(
        AppError,
      );
    });

    test("findMany pages by id in both orders and filters", async () => {
      const repo = (await open()).repo(things);
      for (const [i, org] of ["a", "b", "a", "a", "b"].entries())
        await repo.insert({ id: `id${i}`, name: `n${i}`, org, tags: [] });
      const first = await repo.findMany({ limit: 2 });
      expect(first.items.map((t) => t.id)).toEqual(["id0", "id1"]);
      const second = await repo.findMany({ limit: 2, after: first.next ?? undefined });
      expect(second.items.map((t) => t.id)).toEqual(["id2", "id3"]);
      const last = await repo.findMany({ limit: 2, after: second.next ?? undefined });
      expect(last).toEqual({ items: [expect.objectContaining({ id: "id4" })], next: null });
      const newest = await repo.findMany({ order: "desc", limit: 2, where: { org: "a" } });
      expect(newest.items.map((t) => t.id)).toEqual(["id3", "id2"]);
      const older = await repo.findMany({ order: "desc", where: { org: "a" }, after: "id2" });
      expect(older).toEqual({ items: [expect.objectContaining({ id: "id0" })], next: null });
    });

    test("update merges top-level fields and never changes the id", async () => {
      const repo = (await open()).repo(things);
      const made = await repo.insert({ name: "u", org: "o", tags: ["a"] });
      const updated = await repo.update(made.id, { tags: ["b"], id: "hijack" } as never);
      expect(updated).toEqual({ ...made, tags: ["b"] });
      expect(await repo.update("missing", { name: "x" })).toBeNull();
    });

    test("sortBy and atMost: only rows up to a bound, in that field's order, one page", async () => {
      const repo = (await open()).repo(things);
      for (const [name, note] of [
        ["c", "2026-03"],
        ["a", "2026-01"],
        ["d", "2026-09"],
        ["b", "2026-02"],
      ])
        await repo.insert({ name, org: "o", tags: [], note });
      const due = await repo.findMany({
        where: { org: "o" },
        atMost: { note: "2026-03" },
        sortBy: "note",
        limit: 2,
      });
      expect(due.items.map((t) => t.name)).toEqual(["a", "b"]);
      const newest = await repo.findMany({
        where: { org: "o" },
        sortBy: "note",
        order: "desc",
        limit: 1,
      });
      expect(newest.items.map((t) => t.name)).toEqual(["d"]);
    });

    test("updateMany changes every matching row in one step and counts them", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ name: "m1", org: "many", tags: [], note: null });
      await repo.insert({ name: "m2", org: "many", tags: [], note: null });
      await repo.insert({ name: "m3", org: "many", tags: [], note: "read" });
      await repo.insert({ name: "other", org: "else", tags: [], note: null });
      expect(await repo.updateMany({ org: "many", note: null }, { note: "read" })).toBe(2);
      expect((await repo.findMany({ where: { org: "many", note: "read" } })).items).toHaveLength(3);
      expect((await repo.findOne({ name: "other" }))?.note).toBeNull();
    });

    test("updateIf changes a row only while it still matches, in one step", async () => {
      const repo = (await open()).repo(things);
      const made = await repo.insert({ name: "c", org: "o", tags: [] });
      expect(await repo.updateIf(made.id, { org: "other" }, { name: "x" })).toBeNull();
      expect((await repo.findById(made.id))?.name).toBe("c");
      const won = await repo.updateIf(made.id, { org: "o", name: "c" }, { org: "taken" });
      expect(won).toMatchObject({ id: made.id, org: "taken" });
      // A second claimant working from the same old view loses.
      expect(await repo.updateIf(made.id, { org: "o" }, { org: "again" })).toBeNull();
      expect(await repo.updateIf("missing", {}, { name: "x" })).toBeNull();
    });

    test("an update that breaks a unique index is CONFLICT", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ name: "taken", org: "o", tags: [] });
      const other = await repo.insert({ name: "free", org: "o", tags: [] });
      await expect(repo.update(other.id, { name: "taken" })).rejects.toMatchObject({
        code: "CONFLICT",
      });
    });

    test("remove reports whether something was removed", async () => {
      const repo = (await open()).repo(things);
      const made = await repo.insert({ name: "r", org: "o", tags: [] });
      expect(await repo.remove(made.id)).toBe(true);
      expect(await repo.remove(made.id)).toBe(false);
    });

    test("a transaction commits together, and rolls back on a throw", async () => {
      const db = await open();
      const result = await db.transaction(async (tx) => {
        await tx.repo(things).insert({ id: "t1", name: "t1", org: "o", tags: [] });
        return tx.transaction(async (inner) =>
          inner.repo(things).insert({ id: "t2", name: "t2", org: "o", tags: [] }),
        );
      });
      expect(result.id).toBe("t2");
      expect(await db.repo(things).findById("t1")).not.toBeNull();
      await expect(
        db.transaction(async (tx) => {
          await tx.repo(things).insert({ id: "t3", name: "t3", org: "o", tags: [] });
          throw new Error("abort");
        }),
      ).rejects.toThrow("abort");
      expect(await db.repo(things).findById("t3")).toBeNull();
    });

    test("where and ids from untrusted input cannot inject operators", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ name: "secret", org: "o", tags: [] });
      const bad = [
        () => repo.findOne({ name: { $ne: null } } as never),
        () => repo.findOne({ $where: "1" } as never),
        () => repo.findOne({ "a.b": "x" } as never),
        () => repo.findOne({ tags: ["a"] } as never),
        () => repo.findById({ $gt: "" } as never),
        () => repo.update({ $gt: "" } as never, { name: "x" }),
        () => repo.remove({ $gt: "" } as never),
        () => repo.insert({ name: "x", org: "o", tags: [], _id: "evil" } as never),
        () => repo.insert({ name: "x", org: "o", tags: [], $set: 1 } as never),
      ];
      for (const run of bad) await expect(run()).rejects.toMatchObject({ code: "VALIDATION" });
    });

    test("undefined in where or patch is ignored; an empty patch changes nothing", async () => {
      const repo = (await open()).repo(things);
      const made = await repo.insert({ name: "w", org: "o", tags: [] });
      expect(await repo.findOne({ org: "o", name: undefined })).toEqual(made);
      expect(await repo.update(made.id, {})).toEqual(made);
      expect(await repo.update(made.id, { name: undefined, org: "p" })).toEqual({
        ...made,
        org: "p",
      });
    });

    test("null in where matches a null or missing field", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ id: "n1", name: "n1", org: "o", tags: [], note: null });
      await repo.insert({ id: "n2", name: "n2", org: "o", tags: [] });
      await repo.insert({ id: "n3", name: "n3", org: "o", tags: [], note: "x" });
      const found = await repo.findMany({ where: { note: null } });
      expect(found.items.map((t) => t.id)).toEqual(["n1", "n2"]);
    });

    test("a unique index allows many documents without the field", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ name: "m1", org: "o", tags: [] });
      await repo.insert({ name: "m2", org: "o", tags: [] });
      await repo.insert({ name: "m5", org: "o", tags: [], code: null });
      await repo.insert({ name: "m6", org: "o", tags: [], code: null });
      await repo.insert({ name: "m3", org: "o", tags: [], code: "c" });
      await expect(
        repo.insert({ name: "m4", org: "o", tags: [], code: "c" }),
      ).rejects.toMatchObject({
        code: "CONFLICT",
      });
    });

    test("a unique index keeps values of different types apart", async () => {
      const repo = (await open()).repo(things);
      const codes: unknown[] = [true, 1, "1", "true"];
      for (const [i, code] of codes.entries())
        await repo.insert({ name: `t${i}`, org: "o", tags: [], code: code as string });
      await expect(
        repo.insert({ name: "t9", org: "o", tags: [], code: 1 as unknown as string }),
      ).rejects.toMatchObject({ code: "CONFLICT" });
    });

    test("caller-chosen ids page in byte order", async () => {
      const repo = (await open()).repo(things);
      for (const id of ["b", "B", "a", "_"])
        await repo.insert({ id, name: id, org: "o", tags: [] });
      expect((await repo.findMany()).items.map((t) => t.id)).toEqual(["B", "_", "a", "b"]);
      expect((await repo.findMany({ after: "_" })).items.map((t) => t.id)).toEqual(["a", "b"]);
    });

    test("a CONFLICT inside a transaction rolls the whole transaction back", async () => {
      const db = await open();
      await db.repo(things).insert({ name: "dup", org: "o", tags: [] });
      await expect(
        db.transaction(async (tx) => {
          await tx.repo(things).insert({ id: "c1", name: "c1", org: "o", tags: [] });
          await tx.repo(things).insert({ name: "dup", org: "o", tags: [] });
        }),
      ).rejects.toMatchObject({ code: "CONFLICT" });
      expect(await db.repo(things).findById("c1")).toBeNull();
    });

    /** Ten rows: amounts 9, 10 and 100 (text order differs), ties, a null and a missing one. */
    const seedAmounts = async (repo: Repo<Thing>): Promise<void> => {
      const amounts = [100, 9, 10, null, 9, undefined, 10, -1, 2.5, 9];
      for (const [i, amount] of amounts.entries())
        await repo.insert({ id: `r${i}`, name: `row ${i}`, org: "o", tags: [], amount });
    };
    const ASC = ["r3", "r5", "r7", "r8", "r1", "r4", "r9", "r2", "r6", "r0"];
    const idsOf = (page: { rows: Thing[] }) => page.rows.map((t) => t.id);

    test("findPage: numbers sort as numbers, with a total, and a page past the end is the last", async () => {
      const repo = (await open()).repo(things);
      await seedAmounts(repo);
      const first = await repo.findPage({ sortBy: "amount", limit: 4 });
      expect(first).toMatchObject({ total: 10, page: 1, size: 4 });
      expect(idsOf(first)).toEqual(ASC.slice(0, 4));
      const past = await repo.findPage({ sortBy: "amount", limit: 4, page: 99 });
      expect(past).toMatchObject({ total: 10, page: 3 });
      expect(idsOf(past)).toEqual(ASC.slice(8));
      const desc = await repo.findPage({ sortBy: "amount", order: "desc" });
      expect(idsOf(desc)).toEqual(ASC.toReversed());
      expect(await repo.findPage({ where: { org: "none" }, page: 3 })).toEqual({
        rows: [],
        total: 0,
        page: 1,
        size: 25,
      });
    });

    test("findCursorPage: every row once, forward and back, through ties and nulls", async () => {
      const repo = (await open()).repo(things);
      await seedAmounts(repo);
      for (const sortBy of ["amount", undefined] as const)
        for (const order of ["asc", "desc"] as const)
          for (const limit of [1, 3]) {
            const up = sortBy ? ASC : ASC.toSorted();
            const expected = order === "asc" ? up : up.toReversed();
            const pages = [await repo.findCursorPage({ sortBy, order, limit })];
            for (
              let next: string | null | undefined = pages[0]?.nextCursor;
              next;
              next = pages.at(-1)?.nextCursor
            )
              pages.push(await repo.findCursorPage({ sortBy, order, limit, after: next }));
            expect(pages.flatMap(idsOf)).toEqual(expected);
            expect(pages[0]?.prevCursor).toBeNull();
            const back = [pages.at(-1) as (typeof pages)[number]];
            for (
              let prev: string | null | undefined = back[0]?.prevCursor;
              prev;
              prev = back[0]?.prevCursor
            )
              back.unshift(await repo.findCursorPage({ sortBy, order, limit, before: prev }));
            expect(back.flatMap(idsOf)).toEqual(expected);
          }
    });

    test("a cursor survives its row being removed; a bad one reads the first page", async () => {
      const repo = (await open()).repo(things);
      await seedAmounts(repo);
      const first = await repo.findCursorPage({ sortBy: "amount", limit: 5 });
      await repo.remove("r1");
      const next = await repo.findCursorPage({
        sortBy: "amount",
        limit: 5,
        after: first.nextCursor ?? undefined,
      });
      expect(idsOf(next)).toEqual(ASC.slice(5));
      const bad = [
        "%%%",
        encodeCursor({ v: "\0", id: "r1" }),
        encodeCursor({ v: "\uD800", id: "r1" }),
        encodeCursor({ v: 1, id: "\0" }),
      ];
      for (const after of bad)
        expect(idsOf(await repo.findCursorPage({ sortBy: "amount", limit: 2, after }))).toEqual(
          ASC.slice(0, 2),
        );
      // The wrong type for the column: an odd page, never an error.
      const odd = encodeCursor({ v: "text", id: "r1" });
      await expect(repo.findCursorPage({ sortBy: "amount", after: odd })).resolves.toBeDefined();
    });

    test("search: contains, any case, any listed field, wildcards taken literally", async () => {
      const repo = (await open()).repo(things);
      await repo.insert({ id: "s1", name: "Invoice ALPHA", org: "o", tags: [], note: "x" });
      await repo.insert({ id: "s2", name: "100% done", org: "o", tags: [], note: "alphabet" });
      await repo.insert({ id: "s3", name: "a_b\\c (d)", org: "p", tags: [] });
      const find = async (text: string, where = {}) =>
        idsOf(await repo.findPage({ where, search: { text, fields: ["name", "note"] } }));
      expect(await find("alpha")).toEqual(["s1", "s2"]);
      expect(await find("alpha", { org: "p" })).toEqual([]);
      expect(await find("%")).toEqual(["s2"]);
      expect(await find("_")).toEqual(["s3"]);
      expect(await find("b\\c (")).toEqual(["s3"]);
      expect(await find(".*")).toEqual([]);
      expect(await find("  ")).toEqual(["s1", "s2", "s3"]);
      expect(await find(`${"z".repeat(300)}`)).toEqual([]);
      const cursor = await repo.findCursorPage({
        search: { text: "ALPHA", fields: ["name", "note"] },
        limit: 1,
      });
      expect(idsOf(cursor)).toEqual(["s1"]);
      expect(cursor.nextCursor).not.toBeNull();
    });

    test("range: from gte up to but not including lt, numbers and ISO dates", async () => {
      const repo = (await open()).repo(things);
      await seedAmounts(repo);
      const mid = await repo.findPage({ sortBy: "amount", range: { amount: { gte: 9, lt: 100 } } });
      expect(idsOf(mid)).toEqual(["r1", "r4", "r9", "r2", "r6"]);
      expect(mid.total).toBe(5);
      for (const day of ["01", "02", "03"])
        await repo.insert({
          id: `d${day}`,
          name: day,
          org: "d",
          tags: [],
          note: `2026-12-${day}T08:00:00.000Z`,
        });
      const days = await repo.findPage({
        range: { note: { gte: "2026-12-02", lt: "2026-12-03" } },
      });
      expect(idsOf(days)).toEqual(["d02"]);
    });

    test("findMany sorts and bounds numbers as numbers", async () => {
      const repo = (await open()).repo(things);
      await seedAmounts(repo);
      const sorted = await repo.findMany({ sortBy: "amount" });
      expect(sorted.items.map((t) => t.id)).toEqual(ASC);
      const low = await repo.findMany({ sortBy: "amount", atMost: { amount: 10 } });
      expect(low.items.map((t) => t.id)).toEqual(ASC.slice(2, 9));
    });

    test("list options from untrusted input cannot inject", async () => {
      const repo = (await open()).repo(things);
      const bad = [
        { sortBy: "amount') --" },
        { sortBy: "_id" },
        { where: { name: { $ne: null } } },
        { range: { amount: { gte: { $gt: 0 } } } },
        { range: { "a.b": { gte: 1 } } },
        { search: { text: "x", fields: ["name'"] } },
        { search: { text: "x", fields: [] } },
      ];
      for (const options of bad) {
        await expect(repo.findPage(options as never)).rejects.toMatchObject({ code: "VALIDATION" });
        await expect(repo.findCursorPage(options as never)).rejects.toMatchObject({
          code: "VALIDATION",
        });
      }
    });

    test("ping answers", async () => {
      await expect((await open()).ping()).resolves.toBeUndefined();
    });
  });
};
