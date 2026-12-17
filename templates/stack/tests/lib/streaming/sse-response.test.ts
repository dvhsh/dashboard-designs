/**
 * @file sse-response.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the event-stream response: headers that stop caching and proxy buffering,
 *   frames sent, the heartbeat, and cleanup exactly once when the client goes.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { STREAM_HEARTBEAT_MS } from "@/constants/streaming";
import { parseSse } from "@/lib/streaming/sse";
import { sseResponse } from "@/lib/streaming/sse-response";

afterEach(() => vi.useRealTimers());

const reader = (res: Response) => {
  const r = (res.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  return async () => decoder.decode((await r.read()).value);
};

describe("sseResponse", () => {
  test("headers stop caching and buffering", () => {
    const res = sseResponse(new Request("http://x/s"), () => () => {});
    expect(res.headers.get("content-type")).toBe("text/event-stream; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-cache, no-transform");
    expect(res.headers.get("x-accel-buffering")).toBe("no");
  });

  test("sent frames arrive, then a heartbeat, and abort cleans up once", async () => {
    vi.useFakeTimers();
    const c = new AbortController();
    const cleanup = vi.fn();
    const res = sseResponse(new Request("http://x/s", { signal: c.signal }), (send) => {
      send({ event: "ready", data: { ok: true } });
      return cleanup;
    });
    const next = reader(res);
    expect(parseSse(await next(), "").frames).toEqual([{ event: "ready", data: '{"ok":true}' }]);
    vi.advanceTimersByTime(STREAM_HEARTBEAT_MS);
    expect(await next()).toBe(": ping\n\n");
    c.abort();
    c.abort();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  test("a start that throws stops the heartbeat and errors the body", async () => {
    vi.useFakeTimers();
    const res = sseResponse(new Request("http://x/s"), () => {
      throw new Error("boom");
    });
    expect(vi.getTimerCount()).toBe(0);
    await expect((res.body as ReadableStream).getReader().read()).rejects.toThrow("boom");
  });

  test("a cancelled body cleans up and later sends are ignored", async () => {
    const cleanup = vi.fn();
    let send: (f: { data: unknown }) => void = () => {};
    const res = sseResponse(new Request("http://x/s"), (s) => {
      send = s;
      return cleanup;
    });
    await (res.body as ReadableStream).cancel();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(() => send({ data: 1 })).not.toThrow();
  });
});
