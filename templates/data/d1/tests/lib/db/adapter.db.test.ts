/**
 * @file adapter.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description D1 adapter: the shared contract, batched transactions, schema and better-auth.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { createAuth } from "@/lib/auth/auth";
import {
  authDatabase,
  d1Db,
  ensureSchema,
  indexName,
  isUniqueViolation,
  migrateAuth,
} from "@/lib/db/adapter";
import { type Collection, type Doc, defineCollection } from "@/lib/db/types";
import { memoryKv } from "@/lib/kv";
import { memoryMailer } from "@/lib/mail/memory";
import { dbContract, things } from "../../_helpers/db-contract";
import { openTestDb, testD1 } from "../../_helpers/test-db";

dbContract(() => openTestDb([things as unknown as Collection<Doc>]));

describe("d1 adapter", () => {
  test("unique violations are recognised, nothing else", () => {
    expect(isUniqueViolation(new Error("D1_ERROR: UNIQUE constraint failed: things.x"))).toBe(true);
    expect(isUniqueViolation(new Error("no such table"))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });

  test("reads inside a transaction see the data from before it", async () => {
    const db = await openTestDb([things as unknown as Collection<Doc>]);
    let seen: unknown = "unset";
    await db.transaction(async (tx) => {
      await tx.repo(things).insert({ id: "p1", name: "p1", org: "o", tags: [] });
      seen = await tx.repo(things).findById("p1");
    });
    expect(seen).toBeNull();
    expect(await db.repo(things).findById("p1")).not.toBeNull();
  });

  test("an update in a transaction returns the merged document and commits it", async () => {
    const db = await openTestDb([things as unknown as Collection<Doc>]);
    await db.repo(things).insert({ id: "u1", name: "u1", org: "o", tags: [] });
    const updated = await db.transaction((tx) => tx.repo(things).update("u1", { org: "p" }));
    expect(updated).toMatchObject({ id: "u1", org: "p", name: "u1" });
    expect(await db.repo(things).findById("u1")).toMatchObject({ org: "p" });
  });

  test("two updates to one document in a transaction both land", async () => {
    const db = await openTestDb([things as unknown as Collection<Doc>]);
    await db.repo(things).insert({ id: "m1", name: "m1", org: "o", tags: [] });
    await db.transaction(async (tx) => {
      await tx.repo(things).update("m1", { name: "renamed" });
      await tx.repo(things).update("m1", { org: "p" });
    });
    expect(await db.repo(things).findById("m1")).toMatchObject({ name: "renamed", org: "p" });
  });

  test("an update writes only its own fields, and null sets null", async () => {
    const db = await openTestDb([things as unknown as Collection<Doc>]);
    await db.repo(things).insert({ id: "m2", name: "m2", org: "o", tags: ["a"] });
    const updated = await db.repo(things).update("m2", { org: null } as never);
    expect(updated).toEqual({ id: "m2", name: "m2", org: null, tags: ["a"] });
  });

  test("an untyped unique index from an older version is replaced by the typed one", async () => {
    const legacy = defineCollection("legacy_typed", [
      { fields: ["k"], unique: true },
    ]) as unknown as Collection<Doc>;
    const d1 = await testD1();
    await d1.prepare('create table "legacy_typed" (id text primary key, doc text not null)').run();
    await d1
      .prepare(
        `create unique index "${indexName("legacy_typed", ["k"])}" on "legacy_typed" (json_extract(doc, '$.k'))`,
      )
      .run();
    await ensureSchema(d1, [legacy], (error) => {
      throw error;
    });
    const repo = d1Db(d1).repo(legacy);
    await repo.insert({ k: true });
    await repo.insert({ k: 1 });
    await expect(repo.insert({ k: 1 })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  test("booleans, numbers and strings never match each other", async () => {
    const flags = defineCollection<{ id: string; v: string | number | boolean }>("flags");
    const db = await openTestDb([flags as unknown as Collection<Doc>]);
    const repo = db.repo(flags);
    await repo.insert({ id: "a", v: true });
    await repo.insert({ id: "b", v: 1 });
    await repo.insert({ id: "c", v: "1" });
    expect((await repo.findMany({ where: { v: true } })).items.map((d) => d.id)).toEqual(["a"]);
    expect((await repo.findMany({ where: { v: 1 } })).items.map((d) => d.id)).toEqual(["b"]);
    expect((await repo.findMany({ where: { v: "1" } })).items.map((d) => d.id)).toEqual(["c"]);
  });

  test("creating the schema twice is harmless", async () => {
    const d1 = await testD1();
    const onError = vi.fn();
    await ensureSchema(d1, [things as unknown as Collection<Doc>], onError);
    await ensureSchema(d1, [things as unknown as Collection<Doc>], onError);
    expect(onError).not.toHaveBeenCalled();
  });

  test("authDatabase is the D1 binding itself", async () => {
    const d1 = await testD1();
    expect(authDatabase("", d1)).toBe(d1);
  });

  test("migrateAuth reports a first failure at warn, then retries once", async () => {
    const migrate = vi.fn().mockRejectedValueOnce(new Error("busy")).mockResolvedValue(undefined);
    const report = vi.fn();
    await migrateAuth({}, { migrate, report });
    expect(report).toHaveBeenCalledWith("warn", expect.any(Error), { kind: "authMigration" });
    expect(migrate).toHaveBeenCalledTimes(2);
  });

  test("migrateAuth creates better-auth's tables on D1, and running it again is harmless", async () => {
    const d1 = await testD1();
    const auth = createAuth({
      database: authDatabase("", d1),
      secret: "test-secret-test-secret-test-secret-00",
      baseURL: "http://localhost:3000",
      kv: memoryKv(),
      mailer: memoryMailer(),
      signIn: { password: true, passkey: true, magicLink: true, totp: "optional" },
    });
    await migrateAuth(auth.options);
    await migrateAuth(auth.options);
    const made = await auth.api.createUser({
      body: {
        email: "d1@example.com",
        password: "correct horse battery",
        name: "D1",
        role: "user",
      },
    });
    expect(made.user.email).toBe("d1@example.com");
  });
});
