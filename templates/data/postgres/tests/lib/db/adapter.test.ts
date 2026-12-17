/**
 * @file adapter.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The Postgres adapter meets the repository contract; pool transactions commit and roll back.
 * @whererun [SERVER]
 */

import type { Pool } from "pg";
import { describe, expect, test, vi } from "vitest";
import { isRetryable, poolClient } from "@/lib/db/adapter";
import type { Collection, Doc } from "@/lib/db/types";
import { dbContract, things } from "../../_helpers/db-contract";
import { openTestDb } from "../../_helpers/test-db";

dbContract(() => openTestDb([things as unknown as Collection<Doc>]));

describe("postgres adapter", () => {
  test("serialization failures and deadlocks are retryable, nothing else", () => {
    expect(isRetryable({ code: "40001" })).toBe(true);
    expect(isRetryable({ code: "40P01" })).toBe(true);
    expect(isRetryable({ code: "23505" })).toBe(false);
    expect(isRetryable(null)).toBe(false);
  });

  const fakePool = (fail = false) => {
    const conn = {
      query: vi.fn(async (text: string) => {
        if (fail && text === "insert") throw new Error("boom");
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
});
