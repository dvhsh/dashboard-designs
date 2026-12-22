/**
 * @file list.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Checked list options, the page clamp, and turning read rows into a cursor page.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { decodeCursor, encodeCursor } from "@/lib/data-views/paging";
import { clampPage, cleanList, SEARCH_MAX, seekOf, toCursorPage } from "@/lib/db/list";

type Row = { id: string; n: number | boolean };

describe("cleanList", () => {
  test("defaults, and the size stays between 1 and the largest page", () => {
    expect(cleanList<Row>({})).toMatchObject({ sortBy: "id", desc: false, size: 25, search: null });
    expect(cleanList<Row>({ limit: 9999 }).size).toBe(250);
    expect(cleanList<Row>({ limit: 0 }).size).toBe(1);
  });

  test("search text is trimmed and capped; blank text is no search", () => {
    const search = (text: string) => cleanList<Row>({ search: { text, fields: ["id"] } }).search;
    expect(search(" a\0b ")?.text).toBe("ab");
    expect(search("x".repeat(SEARCH_MAX + 50))?.text).toHaveLength(SEARCH_MAX);
    expect(search("   ")).toBeNull();
  });
});

describe("clampPage", () => {
  test("stays between the first and the last page", () => {
    expect(clampPage(undefined, 100, 25)).toBe(1);
    expect(clampPage(-3, 100, 25)).toBe(1);
    expect(clampPage(9, 101, 25)).toBe(5);
    expect(clampPage(9, 0, 25)).toBe(1);
  });
});

describe("cursors", () => {
  const list = cleanList<Row>({ sortBy: "n", limit: 2 });
  const rows = [1, 2, 3].map((n) => ({ id: `r${n}`, n }));

  test("after wins over before, and a bad cursor starts over", () => {
    const [after, before] = [encodeCursor({ v: 1, id: "a" }), encodeCursor({ v: 2, id: "b" })];
    expect(seekOf({ after, before })).toEqual({ from: { v: 1, id: "a" }, back: false });
    expect(seekOf({ before })).toEqual({ from: { v: 2, id: "b" }, back: true });
    expect(seekOf({ before: "%%%" })).toEqual({ from: null, back: false });
  });

  test("the extra row says there is a next page", () => {
    const page = toCursorPage(rows, list, { from: null, back: false });
    expect(page.rows.map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(decodeCursor(page.nextCursor ?? undefined)).toEqual({ v: 2, id: "r2" });
    expect(page.prevCursor).toBeNull();
  });

  test("a page read backwards comes out in order", () => {
    const page = toCursorPage(rows.toReversed(), list, { from: { v: 4, id: "r4" }, back: true });
    expect(page.rows.map((r) => r.id)).toEqual(["r2", "r3"]);
    expect(decodeCursor(page.prevCursor ?? undefined)).toEqual({ v: 2, id: "r2" });
  });

  test("a field that holds neither text nor numbers cannot carry a cursor", () => {
    const flags = [1, 2, 3].map((n) => ({ id: `r${n}`, n: true }));
    expect(() => toCursorPage(flags, list, { from: null, back: false })).toThrow("page by n");
  });
});
