/**
 * @file storage.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Disk storage: round trip, content type, listing pages, missing keys, key clashes and symlinks.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { diskStorage } from "@/lib/storage";

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "storage-"));
  dirs.push(dir);
  return dir;
};
const fresh = () => diskStorage(tmp());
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

  test("a key named like a content-type file stays its own file", async () => {
    const s = fresh();
    await s.put("a.txt", "hello", { contentType: "text/plain" });
    await s.put("a.txt.content-type", "evil");
    expect((await s.get("a.txt"))?.contentType).toBe("text/plain");
    expect(await text((await s.get("a.txt.content-type"))?.body as ReadableStream)).toBe("evil");
    expect((await s.list("")).keys).toEqual(["a.txt", "a.txt.content-type"]);
  });

  test("a key that is both a file and a folder is CONFLICT, never a raw error", async () => {
    const s = fresh();
    await s.put("a", "x");
    await expect(s.put("a/b", "y")).rejects.toMatchObject({ code: "CONFLICT" });
    await s.put("x/y", "z");
    await expect(s.put("x", "w")).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await s.get("a/b")).toBeNull();
    expect(await s.get("x")).toBeNull();
    await expect(s.remove("a/b")).resolves.toBeUndefined();
    await expect(s.remove("x")).resolves.toBeUndefined();
    expect(await text((await s.get("x/y"))?.body as ReadableStream)).toBe("z");
  });

  test("symlinks inside the store are never followed", async () => {
    const root = tmp();
    const outside = tmp();
    fs.writeFileSync(path.join(outside, "secret"), "secret");
    const s = diskStorage(root);
    await s.put("keep", "k");
    fs.symlinkSync(path.join(outside, "secret"), path.join(root, "data", "link"));
    fs.symlinkSync(outside, path.join(root, "data", "dir"));
    expect(await s.get("link")).toBeNull();
    expect(await s.get("dir/secret")).toBeNull();
    await expect(s.put("link", "x")).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(s.put("dir/new", "x")).rejects.toMatchObject({ code: "CONFLICT" });
    await s.remove("dir/secret");
    expect(fs.readFileSync(path.join(outside, "secret"), "utf8")).toBe("secret");
    expect(fs.readdirSync(outside)).toEqual(["secret"]);
    expect((await s.list("")).keys).toEqual(["keep"]);
  });

  test("a key used as a folder can be a file again once its files are removed", async () => {
    const s = fresh();
    await s.put("a/b/c", "x", { contentType: "text/plain" });
    await s.remove("a/b/c");
    await s.put("a", "now a file");
    expect(await text((await s.get("a"))?.body as ReadableStream)).toBe("now a file");
    expect((await s.list("")).keys).toEqual(["a"]);
  });

  test("removing one file keeps its folder while siblings remain", async () => {
    const s = fresh();
    await s.put("d/1", "x");
    await s.put("d/2", "y");
    await s.remove("d/1");
    expect((await s.list("")).keys).toEqual(["d/2"]);
    await expect(s.put("d", "z")).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
