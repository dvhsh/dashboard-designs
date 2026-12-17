/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests GET /api/activity/stream: `ready`, then missed events oldest first, then new
 *   events as they happen; the ticker stops when the client goes.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { GET } from "@/app/api/activity/stream/route";
import { ACTIVITY_TICK_MS } from "@/lib/sample/activity-data";
import { parseSse } from "@/lib/streaming/sse";

afterEach(() => vi.useRealTimers());

describe("GET /api/activity/stream", () => {
  test("ready, missed events, live events, then cleanup on abort", async () => {
    vi.useFakeTimers();
    const c = new AbortController();
    const res = await GET(
      new Request("http://x/api/activity/stream?after=2", { signal: c.signal }),
    );
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const reader = (res.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();
    const frames = async (n: number) => {
      const out = [];
      let carry = "";
      while (out.length < n) {
        const parsed = parseSse(decoder.decode((await reader.read()).value), carry);
        carry = parsed.carry;
        out.push(...parsed.frames);
      }
      return out;
    };
    const first = await frames(3);
    expect(first.map((f) => f.event)).toEqual(["ready", "activity", "activity"]);
    expect(first.slice(1).map((f) => JSON.parse(f.data).seq)).toEqual([3, 4]);
    vi.advanceTimersByTime(ACTIVITY_TICK_MS);
    const live = await frames(1);
    expect(live.map((f) => [f.event, f.id])).toEqual([["activity", "5"]]);
    c.abort();
    expect(vi.getTimerCount()).toBe(0);
  });
});
