/**
 * @file storage.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Disk storage: round trip, content type, listing pages, missing keys.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { diskStorage } from "@/lib/storage";

const dirs: string[] = [];
const fresh = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "storage-"));
  dirs.push(dir);
  return diskStorage(dir);
};
afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

const text = async (body: ReadableStream) => new Response(body).text();

describe("diskStorage", () => {
  test("put then get returns the bytes and content type", async () => {
    const s = fresh();
    await s.put("u/1/a.txt", "hello", { contentType: "text/plain" });
    const got = await s.get("u/1/a.txt");
    expect(got?.contentType).toBe("text/plain");
    expect(await text(got?.body as ReadableStream)).toBe("hello");
  });

  test("get of a missing key is null; remove of a missing key is fine", async () => {
    const s = fresh();
    expect(await s.get("nope")).toBeNull();
    await expect(s.remove("nope")).resolves.toBeUndefined();
  });

  test("remove deletes", async () => {
    const s = fresh();
    await s.put("a", new TextEncoder().encode("x").buffer as ArrayBuffer);
    await s.remove("a");
    expect(await s.get("a")).toBeNull();
  });

  test("list filters by prefix, sorts and pages after a key", async () => {
    const s = fresh();
    for (const k of ["p/b", "p/a", "q/c", "p/c"]) await s.put(k, "x");
    expect(await s.list("p/")).toEqual({ keys: ["p/a", "p/b", "p/c"], next: null });
    expect(await s.list("p/", "p/a")).toEqual({ keys: ["p/b", "p/c"], next: null });
  });

  test("a bad key never touches the disk", async () => {
    const s = fresh();
    await expect(s.put("../escape", "x")).rejects.toMatchObject({ code: "VALIDATION" });
  });
});
