/**
 * @file client.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The browser side of an upload: asks to start, sends the bytes with progress, and turns every failure into a message key.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { uploadFile } from "@/lib/uploads/client";

type Fake = {
  status: number;
  upload: {
    onprogress: ((e: { loaded: number; total: number; lengthComputable: boolean }) => void) | null;
  };
  onload: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  open: ReturnType<typeof vi.fn>;
  setRequestHeader: ReturnType<typeof vi.fn>;
  send: ReturnType<typeof vi.fn>;
  abort: () => void;
};

const fakeXhr = () => {
  const x: Fake = {
    status: 0,
    upload: { onprogress: null },
    onload: null,
    onerror: null,
    onabort: null,
    open: vi.fn(),
    setRequestHeader: vi.fn(),
    send: vi.fn(),
    abort: () => x.onabort?.(),
  };
  return x;
};

const file = new File(["hello"], "a.txt", { type: "text/plain" });
const started = async () => ({ ok: true as const, data: { id: "u1", url: "/api/uploads/u1" } });

describe("uploadFile", () => {
  test("sends the bytes and reports progress, then the id", async () => {
    const x = fakeXhr();
    const progress: number[] = [];
    const done = uploadFile(file, "attachment", started, {
      xhr: () => x as never,
      onProgress: (p) => progress.push(p),
    });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(file));
    expect(x.open).toHaveBeenCalledWith("PUT", "/api/uploads/u1");
    x.upload.onprogress?.({ loaded: 2, total: 4, lengthComputable: true });
    x.status = 200;
    x.onload?.();
    expect(await done).toEqual({ ok: true, id: "u1" });
    expect(progress).toEqual([0.5]);
  });

  test("a refused start is its message", async () => {
    const refused = async () => ({
      ok: false as const,
      error: { code: "TOO_LARGE" as const, message: "errors.uploadTooBig" },
    });
    expect(
      await uploadFile(file, "attachment", refused, { xhr: () => fakeXhr() as never }),
    ).toEqual({
      ok: false,
      error: "errors.uploadTooBig",
    });
  });

  test("a 415 from the server is the mismatch message, a network error the retry one", async () => {
    const x = fakeXhr();
    const done = uploadFile(file, "attachment", started, { xhr: () => x as never });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalled());
    x.status = 415;
    x.onload?.();
    expect(await done).toEqual({ ok: false, error: "errors.uploadMismatch" });
    const y = fakeXhr();
    const lost = uploadFile(file, "attachment", started, { xhr: () => y as never });
    await vi.waitFor(() => expect(y.send).toHaveBeenCalled());
    y.onerror?.();
    expect(await lost).toEqual({ ok: false, error: "errors.uploadIncomplete" });
  });

  test("aborting stops the request", async () => {
    const x = fakeXhr();
    const controller = new AbortController();
    const done = uploadFile(file, "attachment", started, {
      xhr: () => x as never,
      signal: controller.signal,
    });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalled());
    controller.abort();
    expect(await done).toEqual({ ok: false, error: "aborted" });
  });
});
