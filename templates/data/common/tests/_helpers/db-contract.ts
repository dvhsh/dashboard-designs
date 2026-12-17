/**
 * @file db-contract.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Behaviour every database adapter must have. Each adapter's test runs it.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import type { Db } from "@/lib/db/types";
import { defineCollection } from "@/lib/db/types";
import { AppError } from "@/lib/errors";

type Thing = { id: string; name: string; org: string; tags: string[] };

/** A collection only the contract uses. */
export const things = defineCollection<Thing>("contract_things", [
  { fields: ["name"], unique: true },
  { fields: ["org"] },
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

    test("ping answers", async () => {
      await expect((await open()).ping()).resolves.toBeUndefined();
    });
  });
};
