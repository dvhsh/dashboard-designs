/**
 * @file write.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description CSV out: quoted where it must be, CRLF, a BOM for Excel, and no cell a spreadsheet would run as a formula.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { csvStream, guardCell, toCsv } from "@/lib/csv/write";

const COLS = [
  { key: "a", header: "A" },
  { key: "b", header: "B" },
] as const;

describe("toCsv", () => {
  test("quotes commas, quotes and newlines, with CRLF rows", () => {
    expect(toCsv(COLS, [{ a: 'say "hi", ok', b: "two\nlines" }])).toBe(
      'A,B\r\n"say ""hi"", ok","two\nlines"\r\n',
    );
  });

  test("numbers and empty values", () => {
    expect(toCsv(COLS, [{ a: 12.5, b: null }])).toBe("A,B\r\n12.5,\r\n");
  });
});

describe("guardCell", () => {
  test.each([
    "=1+1",
    "+1",
    "-2+3",
    "@SUM(A1)",
    "\tx",
    "\rx",
    " =1+1",
    "\u00a0=1",
    "\uFF1D1",
    "\n=1",
  ])("%s is kept as text", (v) => {
    expect(guardCell(v)).toBe(`'${v}`);
  });
  test("plain text and plain numbers stay as they are", () => {
    expect(guardCell("hello")).toBe("hello");
    expect(guardCell("-12.5")).toBe("-12.5");
    expect(guardCell("-1e3")).toBe("-1e3");
  });
});

describe("csvStream", () => {
  test("starts with a BOM and streams every row", async () => {
    const items = [
      { a: 1, b: 2 },
      { a: 3, b: 4 },
    ];
    const rows: AsyncIterable<(typeof items)[number]> = {
      [Symbol.asyncIterator]: () => {
        let i = 0;
        return {
          next: async () =>
            i < items.length
              ? { done: false as const, value: items[i++] as (typeof items)[number] }
              : { done: true as const, value: undefined },
        };
      },
    };
    const bytes = new Uint8Array(await new Response(csvStream(COLS, rows)).arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toBe("A,B\r\n1,2\r\n3,4\r\n");
  });
});
