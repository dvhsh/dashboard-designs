/**
 * @file adapter.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The MongoDB adapter meets the repository contract and reports index failures without crashing.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { createAuth } from "@/lib/auth/auth";
import { authDatabase, connectDb, migrateAuth } from "@/lib/db/adapter";
import { type Collection, type Doc, defineCollection } from "@/lib/db/types";
import { memoryKv } from "@/lib/kv";
import { memoryMailer } from "@/lib/mail/memory";
import { dbContract, things } from "../../_helpers/db-contract";
import { openTestDb, testDbName, testDbUrl } from "../../_helpers/test-db";

dbContract(() => openTestDb([things as unknown as Collection<Doc>]));

describe("mongo adapter", () => {
  test("a swallowed CONFLICT fails the transaction instead of retrying forever", async () => {
    const db = await openTestDb([things as unknown as Collection<Doc>]);
    await db.repo(things).insert({ name: "dup", org: "o", tags: [] });
    await expect(
      db.transaction(async (tx) => {
        await tx
          .repo(things)
          .insert({ name: "dup", org: "o", tags: [] })
          .catch(() => null);
        await tx.repo(things).insert({ id: "later", name: "later", org: "o", tags: [] });
      }),
    ).rejects.toBeDefined();
    expect(await db.repo(things).findById("later")).toBeNull();
  }, 20_000);

  test("a unique index blocked by duplicates is reported, start-up goes on", async () => {
    const loose = defineCollection<{ id: string; k: string }>("index_clash");
    const db = await openTestDb([loose as unknown as Collection<Doc>]);
    await db.repo(loose).insert({ k: "dup" });
    await db.repo(loose).insert({ k: "dup" });
    const strict = defineCollection("index_clash", [{ fields: ["k"], unique: true }]);
    const onError = vi.fn();
    const again = await connectDb(
      await testDbUrl(),
      [strict as unknown as Collection<Doc>],
      onError,
    );
    expect(onError).toHaveBeenCalled();
    await again.close();
  });
});

describe("test databases", () => {
  test("each test file gets its own database, even if files share one module (isolate: false)", () => {
    expect(testDbName("tests/a.db.test.ts")).not.toBe(testDbName("tests/b.db.test.ts"));
    expect(testDbName("tests/a.db.test.ts")).toBe(testDbName("tests/a.db.test.ts"));
    expect(testDbName()).toBe(testDbName(expect.getState().testPath));
    expect(testDbName().length).toBeLessThanOrEqual(38);
    expect(() => testDbName("")).toThrow(/test file/);
  });
});

describe("auth database", () => {
  test("better-auth signs up and in on the same database", async () => {
    const auth = createAuth({
      database: authDatabase(await testDbUrl()),
      secret: "test-secret-test-secret-test-secret-00",
      baseURL: "http://localhost:3000",
      kv: memoryKv(),
      mailer: memoryMailer(),
      signIn: { password: true, passkey: true, magicLink: true, totp: "optional" },
    });
    await migrateAuth(auth.options);
    const body = { email: `m${Date.now()}@x.dev`, password: "correct horse battery", name: "M" };
    await auth.api.createUser({ body: { ...body, role: "user" } });
    expect((await auth.api.signInEmail({ body })).user.email).toBe(body.email);
  });
});
