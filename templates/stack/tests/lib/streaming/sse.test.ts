/**
 * @file sse.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the SSE frame parser and writer: frames split across chunks, multi-line data,
 *   CRLF, comments and ids.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { formatSse, parseSse } from "@/lib/streaming/sse";

const all = (chunks: string[]) => {
  let carry = "";
  const frames = [];
  for (const chunk of chunks) {
    const out = parseSse(chunk, carry);
    carry = out.carry;
    frames.push(...out.frames);
  }
  return frames;
};

describe("parseSse", () => {
  test("a frame split across chunks parses like one chunk", () => {
    const text = "event: a\ndata: 1\n\nevent: b\ndata: 2\n\n";
    for (let cut = 1; cut < text.length; cut++) {
      expect(all([text.slice(0, cut), text.slice(cut)])).toEqual(all([text]));
    }
    expect(all([text])).toEqual([
      { event: "a", data: "1" },
      { event: "b", data: "2" },
    ]);
  });

  test("multi-line data joins with newlines; no space after the colon is fine", () => {
    expect(all(["data:one\ndata: two\n\n"])).toEqual([{ event: "message", data: "one\ntwo" }]);
  });

  test("CRLF, comments and ids", () => {
    expect(all([": ping\r\n\r\nid: 7\r\nevent: x\r\ndata: y\r\n\r\n"])).toEqual([
      { event: "x", data: "y", id: "7" },
    ]);
  });

  test("a \\r\\n split between chunks is one line end, and a field may have no colon", () => {
    expect(all(["data: a\r", "\n\r", "\n"])).toEqual([{ event: "message", data: "a" }]);
    expect(all(["data\nretry: 5\n\n"])).toEqual([{ event: "message", data: "" }]);
  });

  test("an unfinished frame waits in the carry", () => {
    const out = parseSse("data: half", "");
    expect(out.frames).toEqual([]);
    expect(out.carry).toBe("data: half");
  });
});

describe("formatSse", () => {
  test("round-trips through the parser", () => {
    const text = formatSse({ event: "activity", data: { a: "x\ny" }, id: 3 });
    expect(all([text])).toEqual([
      { event: "activity", data: JSON.stringify({ a: "x\ny" }), id: "3" },
    ]);
    expect(all([formatSse({ data: "line1\nline2" })])).toEqual([
      { event: "message", data: "line1\nline2" },
    ]);
  });
});
