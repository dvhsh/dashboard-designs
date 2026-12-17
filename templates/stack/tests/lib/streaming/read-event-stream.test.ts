/**
 * @file read-event-stream.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests reading an event stream from a fetch body: frames split across chunks, a
 *   failed response, and stopping on abort.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { readEventStream } from "@/lib/streaming/read-event-stream";
import type { SseFrame } from "@/lib/streaming/sse";

const body = (chunks: string[], hold = false) =>
  new ReadableStream<Uint8Array>({
    start: (c) => {
      for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk));
      if (!hold) c.close();
    },
  });

describe("readEventStream", () => {
  test("frames across chunks reach the callback", async () => {
    const frames: SseFrame[] = [];
    await readEventStream(new Response(body(["event: a\nda", "ta: 1\n\ndata: 2\n\n"])), (f) =>
      frames.push(f),
    );
    expect(frames).toEqual([
      { event: "a", data: "1" },
      { event: "message", data: "2" },
    ]);
  });

  test("a failed response throws", async () => {
    await expect(readEventStream(new Response("no", { status: 500 }), () => {})).rejects.toThrow(
      "stream failed: 500",
    );
    await expect(readEventStream(new Response(null), () => {})).rejects.toThrow("no body");
  });

  test("abort stops reading an open stream", async () => {
    const c = new AbortController();
    const frames: SseFrame[] = [];
    const done = readEventStream(
      new Response(body(["data: 1\n\n"], true)),
      (f) => {
        frames.push(f);
        c.abort();
      },
      c.signal,
    );
    await done;
    expect(frames).toHaveLength(1);
  });
});
