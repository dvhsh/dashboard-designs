/**
 * @file index.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description getDb connects once per process and retries after a failed connect.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { getDb } from "@/lib/db";
import type { Db } from "@/lib/db/types";

const reset = () => {
  delete (globalThis as { __db?: unknown }).__db;
};

describe("getDb", () => {
  afterEach(reset);

  test("connects once and shares the handle", async () => {
    reset();
    const db = { ping: async () => {} } as Db;
    const connect = vi.fn(async () => db);
    expect(await getDb({ url: "x://y", connect })).toBe(db);
    expect(await getDb({ url: "x://y", connect })).toBe(db);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenCalledWith("x://y", expect.any(Array), expect.any(Function));
  });

  test("a failed connect is retried on the next call", async () => {
    reset();
    const connect = vi
      .fn()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce({} as Db);
    await expect(getDb({ url: "x://y", connect })).rejects.toThrow("down");
    await expect(getDb({ url: "x://y", connect })).resolves.toEqual({});
  });

  test("unshared connections connect on every call (Hyperdrive on Workers)", async () => {
    reset();
    const connect = vi.fn(async () => ({}) as Db);
    await getDb({ url: "x://y", connect, share: false });
    await getDb({ url: "x://y", connect, share: false });
    expect(connect).toHaveBeenCalledTimes(2);
  });
});
