/**
 * @file receive.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Receiving bytes: exactly the declared size is stored and marked ready; too many, too few, an image that is not what it claims, an expired or someone else's upload all store nothing.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { receiveUpload } from "@/lib/uploads/receive";
import { startUpload } from "@/lib/uploads/start";
import { memoryStorage } from "../../_helpers/memory-storage";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
const ana: Actor = { kind: "user", id: "ana", role: "user" };
const ben: Actor = { kind: "user", id: "ben", role: "user" };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);

let db: Db;
let storage: ReturnType<typeof memoryStorage>;
beforeEach(async () => {
  db = await openTestDb();
  storage = memoryStorage();
});

const deps = (at = T0) => ({ db, storage, now: () => at });

const put = (bytes: Uint8Array, length = bytes.length) =>
  new Request("http://localhost/api/uploads/x", {
    method: "PUT",
    body: bytes as BodyInit,
    headers: { "content-length": String(length) },
  });

const start = (type: string, size: number, kind: "avatar" | "attachment" = "avatar") =>
  startUpload({ kind, name: "f", size, type }, ana, deps());

const failure = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: unknown) => (e instanceof AppError ? `${e.status} ${e.message}` : String(e)),
  );

describe("receiveUpload", () => {
  test("exactly the declared bytes are stored and the upload is ready", async () => {
    const { id } = await start("image/png", PNG.length);
    await receiveUpload(id, put(PNG), ana, deps());
    expect((await db.repo(uploads).findById(id))?.status).toBe("ready");
    const row = await db.repo(uploads).findById(id);
    const stored = storage.files.get(row?.key ?? "");
    expect(stored?.bytes).toEqual(PNG);
    // R2 needs the length of a streamed body up front.
    expect(stored?.size).toBe(PNG.length);
  });

  test("a JPEG declared as JPEG is accepted", async () => {
    const { id } = await start("image/jpeg", JPEG.length);
    expect(await failure(receiveUpload(id, put(JPEG), ana, deps()))).toBe("ok");
  });

  test("more bytes than declared: 413 and nothing stored", async () => {
    const { id } = await start("application/octet-stream", 10, "attachment");
    const big = new Uint8Array(20_000);
    expect(await failure(receiveUpload(id, put(big, 10), ana, deps()))).toMatch(/^413/);
    expect(storage.files.size).toBe(0);
    expect((await db.repo(uploads).findById(id))?.status).toBe("pending");
  });

  test("fewer bytes than declared: refused and nothing stored", async () => {
    const { id } = await start("application/octet-stream", 100, "attachment");
    expect(await failure(receiveUpload(id, put(new Uint8Array(40), 100), ana, deps()))).not.toBe(
      "ok",
    );
    expect(storage.files.size).toBe(0);
  });

  test("HTML sent as a PNG: 415 and nothing stored", async () => {
    const html = new TextEncoder().encode("<html><script>x</script>");
    const { id } = await start("image/png", html.length);
    expect(await failure(receiveUpload(id, put(html), ana, deps()))).toMatch(/^415/);
    expect(storage.files.size).toBe(0);
  });

  test("someone else's upload is not found", async () => {
    const { id } = await start("image/png", PNG.length);
    expect(await failure(receiveUpload(id, put(PNG), ben, deps()))).toMatch(/^404/);
  });

  test("an expired upload is not found", async () => {
    const { id } = await start("image/png", PNG.length);
    const later = new Date(T0.getTime() + 2 * 3_600_000);
    expect(await failure(receiveUpload(id, put(PNG), ana, deps(later)))).toMatch(/^404/);
  });

  test("a finished upload cannot be overwritten", async () => {
    const { id } = await start("image/png", PNG.length);
    await receiveUpload(id, put(PNG), ana, deps());
    expect(await failure(receiveUpload(id, put(PNG), ana, deps()))).toMatch(/^404/);
  });

  test("a failing second attempt never deletes the bytes a finished one stored", async () => {
    const { id } = await start("image/png", PNG.length);
    // B opens first and stalls mid-body; A then finishes; B then sends too much and fails.
    let push: ReadableStreamDefaultController<Uint8Array> | undefined;
    const slow = new ReadableStream<Uint8Array>({
      start: (c) => {
        push = c;
      },
    });
    const b = receiveUpload(
      id,
      new Request("http://x", {
        method: "PUT",
        body: slow,
        headers: { "content-length": String(PNG.length) },
        duplex: "half",
      } as RequestInit),
      ana,
      deps(),
    ).catch(() => "failed");
    await new Promise((r) => setTimeout(r, 0));
    await receiveUpload(id, put(PNG), ana, deps());
    push?.enqueue(new Uint8Array(PNG.length + 5));
    push?.close();
    expect(await b).toBe("failed");
    const row = await db.repo(uploads).findById(id);
    expect(row?.status).toBe("ready");
    expect(storage.files.get(row?.key ?? "")?.bytes).toEqual(PNG);
  });

  test("a WebP is told by both of its marks", async () => {
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPxx");
    const wave = new TextEncoder().encode("RIFF\0\0\0\0WAVExx");
    const good = await start("image/webp", webp.length);
    expect(await failure(receiveUpload(good.id, put(webp), ana, deps()))).toBe("ok");
    const bad = await start("image/webp", wave.length);
    expect(await failure(receiveUpload(bad.id, put(wave), ana, deps()))).toMatch(/^415/);
  });

  test("the type is still told when the bytes come one at a time", async () => {
    const { id } = await start("image/png", PNG.length);
    const drip = new ReadableStream<Uint8Array>({
      start: (c) => {
        for (const b of PNG) c.enqueue(new Uint8Array([b]));
        c.close();
      },
    });
    const request = new Request("http://x", {
      method: "PUT",
      body: drip,
      headers: { "content-length": String(PNG.length) },
      duplex: "half",
    } as RequestInit);
    expect(await failure(receiveUpload(id, request, ana, deps()))).toBe("ok");
  });

  test("a length header that differs from the declaration, or no body, is refused", async () => {
    const { id } = await start("image/png", PNG.length);
    expect(await failure(receiveUpload(id, put(PNG, 3), ana, deps()))).toMatch(/uploadIncomplete/);
    const empty = new Request("http://x", {
      method: "PUT",
      headers: { "content-length": String(PNG.length) },
    });
    expect(await failure(receiveUpload(id, empty, ana, deps()))).toMatch(/uploadIncomplete/);
  });

  test("a store that fails: its own refusal is kept, anything else reads as incomplete", async () => {
    const { id } = await start("image/png", PNG.length);
    const failing = (error: Error) => ({
      ...deps(),
      storage: { ...storage, put: () => Promise.reject(error) },
    });
    const clash = failing(new AppError("CONFLICT", "errors.fileClash"));
    expect(await failure(receiveUpload(id, put(PNG), ana, clash))).toBe("409 errors.fileClash");
    const disk = failing(new Error("disk full"));
    expect(await failure(receiveUpload(id, put(PNG), ana, disk))).toMatch(/uploadIncomplete/);
  });

  test("only a signed-in person uploads: an API key finds nothing", async () => {
    const { id } = await start("image/png", PNG.length);
    const key: Actor = { kind: "apiKey", id: "k", userId: "ana", role: "user", permissions: {} };
    expect(await failure(receiveUpload(id, put(PNG), key, deps()))).toMatch(/^404/);
  });
});
