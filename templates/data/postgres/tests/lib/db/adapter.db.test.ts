/**
 * @file adapter.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The Postgres adapter meets the repository contract; pool transactions commit and roll back.
 * @whererun [SERVER]
 */

import { PGlite } from "@electric-sql/pglite";
import type { Pool } from "pg";
import { describe, expect, test, vi } from "vitest";
import { createAuth } from "@/lib/auth/auth";
import {
  authDatabase,
  ensureSchema,
  indexName,
  isRetryable,
  migrateAuth,
  poolClient,
  sqlDb,
} from "@/lib/db/adapter";
import { type Collection, type Doc, defineCollection } from "@/lib/db/types";
import { memoryKv } from "@/lib/kv";
import { memoryMailer } from "@/lib/mail/memory";
import { dbContract, things } from "../../_helpers/db-contract";
import { openTestDb, pglitePool } from "../../_helpers/test-db";

dbContract(() => openTestDb([things as unknown as Collection<Doc>]));

describe("postgres adapter", () => {
  test("serialization failures and deadlocks are retryable, nothing else", () => {
    expect(isRetryable({ code: "40001" })).toBe(true);
    expect(isRetryable({ code: "40P01" })).toBe(true);
    expect(isRetryable({ code: "23505" })).toBe(false);
    expect(isRetryable(null)).toBe(false);
  });

  const fakePool = (fail = false, rollbackFails = false) => {
    const conn = {
      query: vi.fn(async (text: string) => {
        if (fail && text === "insert") throw new Error("boom");
        if (rollbackFails && text === "rollback") throw new Error("connection lost");
        return { rows: [{ text }] };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async () => ({ rows: [1] })),
      connect: vi.fn(async () => conn),
      end: vi.fn(async () => {}),
    };
    return { conn, client: poolClient(pool as unknown as Pool), pool };
  };

  test("a pool transaction runs begin, work, commit on one connection", async () => {
    const { conn, client } = fakePool();
    await client.transaction((tx) => tx.query("insert"));
    expect(conn.query.mock.calls.map((c) => c[0])).toEqual(["begin", "insert", "commit"]);
    expect(conn.release).toHaveBeenCalled();
  });

  test("a failed pool transaction rolls back and still releases", async () => {
    const { conn, client } = fakePool(true);
    await expect(client.transaction((tx) => tx.query("insert"))).rejects.toThrow("boom");
    expect(conn.query.mock.calls.map((c) => c[0])).toEqual(["begin", "insert", "rollback"]);
    expect(conn.release).toHaveBeenCalled();
  });

  test("plain queries and close go to the pool", async () => {
    const { client, pool } = fakePool();
    expect((await client.query("select 1")).rows).toEqual([1]);
    await client.close();
    expect(pool.end).toHaveBeenCalled();
  });

  test("a failed rollback keeps the original error and discards the connection", async () => {
    const { conn, client } = fakePool(true, true);
    await expect(client.transaction((tx) => tx.query("insert"))).rejects.toThrow("boom");
    expect(conn.release).toHaveBeenCalledWith(expect.any(Error));
  });

  test("a caught CONFLICT does not abort the transaction (savepoints)", async () => {
    const db = await openTestDb([things as unknown as Collection<Doc>]);
    await db.transaction(async (tx) => {
      const repo = tx.repo(things);
      await repo.insert({ id: "c1", name: "dup", org: "o", tags: [] });
      await expect(repo.insert({ name: "dup", org: "o", tags: [] })).rejects.toMatchObject({
        code: "CONFLICT",
      });
      await repo.insert({ id: "c2", name: "after", org: "o", tags: [] });
    });
    expect((await db.repo(things).findMany()).items.map((t) => t.id)).toEqual(["c1", "c2"]);
  });

  test("index names never collide across collections", async () => {
    const ab = defineCollection<{ id: string; c: string }>("a_b", [
      { fields: ["c"], unique: true },
    ]);
    const a = defineCollection<{ id: string; b: string; c: string }>("a", [
      { fields: ["b", "c"], unique: true },
    ]);
    const db = await openTestDb([ab, a] as unknown as Collection<Doc>[]);
    await db.repo(a).insert({ b: "x", c: "y" });
    await expect(db.repo(a).insert({ b: "x", c: "y" })).rejects.toMatchObject({ code: "CONFLICT" });
    await db.repo(ab).insert({ c: "z" });
    await expect(db.repo(ab).insert({ c: "z" })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  test("an untyped unique index from an older version is replaced by the typed one", async () => {
    const legacy = defineCollection("legacy_typed", [
      { fields: ["k"], unique: true },
    ]) as unknown as Collection<Doc>;
    const { pgliteClient } = await import("../../_helpers/test-db");
    const { PGlite } = await import("@electric-sql/pglite");
    const client = pgliteClient(new PGlite());
    await client.query(
      'create table "legacy_typed" (id text collate "C" primary key, doc jsonb not null)',
    );
    await client.query(
      `create unique index "${indexName("legacy_typed", ["k"])}" on "legacy_typed" ((doc->>'k'))`,
    );
    await ensureSchema(client, [legacy], (error) => {
      throw error;
    });
    const repo = sqlDb(client).repo(legacy);
    await repo.insert({ k: true });
    await repo.insert({ k: "true" });
    await expect(repo.insert({ k: true })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  test("two instances creating the schema at once both succeed", async () => {
    const fresh = defineCollection("race_table", [
      { fields: ["k"], unique: true },
    ]) as unknown as Collection<Doc>;
    const { pgliteClient } = await import("../../_helpers/test-db");
    const { PGlite } = await import("@electric-sql/pglite");
    const client = pgliteClient(new PGlite());
    const onError = vi.fn();
    await Promise.all([
      ensureSchema(client, [fresh], onError),
      ensureSchema(client, [fresh], onError),
    ]);
    expect(onError).not.toHaveBeenCalled();
  });
});

describe("auth database", () => {
  test("authDatabase is a pool better-auth can drive", () => {
    expect(authDatabase("postgres://u@localhost/app")).toHaveProperty("connect");
  });

  test("migrateAuth reports a first failure at warn, then retries once", async () => {
    const first = new Error("relation already exists");
    const migrate = vi.fn().mockRejectedValueOnce(first).mockResolvedValueOnce(undefined);
    const report = vi.fn();
    await migrateAuth({}, { migrate, report });
    expect(migrate).toHaveBeenCalledTimes(2);
    expect(report).toHaveBeenCalledWith("warn", first, { kind: "authMigration" });
  });

  test("migrateAuth creates better-auth's tables, and running it again is harmless", async () => {
    const auth = createAuth({
      database: pglitePool(new PGlite()) as never,
      secret: "test-secret-test-secret-test-secret-00",
      baseURL: "http://localhost:3000",
      kv: memoryKv(),
      mailer: memoryMailer(),
      signIn: { password: true, passkey: true, magicLink: true, totp: "optional" },
    });
    await migrateAuth(auth.options);
    await migrateAuth(auth.options);
    const body = { email: "pg@x.dev", password: "correct horse battery", name: "P" };
    await auth.api.createUser({ body: { ...body, role: "user" } });
    expect((await auth.api.signInEmail({ body })).user.email).toBe("pg@x.dev");
  });
});
