/**
 * @file serve.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reading an upload: the owner and admins only, others get 404; never sniffed; anything but an image downloads with a safely encoded name.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { receiveUpload } from "@/lib/uploads/receive";
import { serveUpload } from "@/lib/uploads/serve";
import { startUpload } from "@/lib/uploads/start";
import { memoryStorage } from "../../_helpers/memory-storage";
import { openTestDb } from "../../_helpers/test-db";

const ana: Actor = { kind: "user", id: "ana", role: "user" };
const ben: Actor = { kind: "user", id: "ben", role: "user" };
const root: Actor = { kind: "user", id: "root", role: "admin" };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);

let db: Db;
let storage: ReturnType<typeof memoryStorage>;
beforeEach(async () => {
  db = await openTestDb();
  storage = memoryStorage();
});

const upload = async (
  name: string,
  type: string,
  bytes: Uint8Array,
  kind: "avatar" | "attachment",
) => {
  const { id } = await startUpload({ kind, name, size: bytes.length, type }, ana, { db });
  await receiveUpload(
    id,
    new Request("http://x", {
      method: "PUT",
      body: bytes as BodyInit,
      headers: { "content-length": String(bytes.length) },
    }),
    ana,
    { db, storage },
  );
  return id;
};

const status = (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e: unknown) => (e instanceof AppError ? e.status : 500),
  );

describe("serveUpload", () => {
  test("the owner reads an image inline, never sniffed", async () => {
    const id = await upload("me.png", "image/png", PNG, "avatar");
    const res = await serveUpload(id, ana, { db, storage });
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-disposition")).toMatch(/^inline/);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG);
  });

  test("another user gets 404, an admin gets the file", async () => {
    const id = await upload("me.png", "image/png", PNG, "avatar");
    expect(await status(serveUpload(id, ben, { db, storage }))).toBe(404);
    expect(await status(serveUpload(id, root, { db, storage }))).toBe(200);
  });

  test("a non-image downloads, its name encoded so no header can be injected", async () => {
    const id = await upload(
      'a"b\r\nSet-Cookie: x=1 é.html',
      "text/html",
      new TextEncoder().encode("<p>"),
      "attachment",
    );
    const res = await serveUpload(id, ana, { db, storage });
    const cd = res.headers.get("content-disposition") ?? "";
    expect(cd).toMatch(/^attachment; filename="[^"\r\n]*"; filename\*=UTF-8''/);
    expect(cd).not.toMatch(/[\r\n]/);
    expect(cd).toContain("%C3%A9");
    // The browser-declared type is never echoed back for a download.
    expect(res.headers.get("content-type")).toBe("application/octet-stream");
  });

  test("a pending upload is not served", async () => {
    const { id } = await startUpload(
      { kind: "avatar", name: "p.png", size: 10, type: "image/png" },
      ana,
      { db },
    );
    expect(await status(serveUpload(id, ana, { db, storage }))).toBe(404);
  });
});
