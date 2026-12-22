/**
 * @file paging.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests list query parsing (defaults, clamps, bad values) and cursor encoding.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { decodeCursor, encodeCursor, parseListQuery } from "@/lib/data-views/paging";

const opts = { sorts: ["title", "amount"], defaultSort: "title" } as const;

describe("parseListQuery", () => {
  test("defaults", () => {
    expect(parseListQuery({}, opts)).toEqual({
      q: "",
      sort: "title",
      dir: "asc",
      size: 25,
      page: 1,
    });
  });
  test("bad page falls back to 1", () => {
    expect(parseListQuery({ page: "-1" }, opts).page).toBe(1);
    expect(parseListQuery({ page: "abc" }, opts).page).toBe(1);
    expect(parseListQuery({ page: "3" }, opts).page).toBe(3);
  });
  test("size must be one of the page sizes", () => {
    expect(parseListQuery({ size: "7" }, opts).size).toBe(25);
    expect(parseListQuery({ size: "9999" }, opts).size).toBe(25);
    expect(parseListQuery({ size: "250" }, opts).size).toBe(250);
  });
  test("unknown sort and dir fall back", () => {
    const q = parseListQuery({ sort: "evil", dir: "sideways" }, { ...opts, defaultDir: "desc" });
    expect(q.sort).toBe("title");
    expect(q.dir).toBe("desc");
  });
  test("trims q, takes the first of repeated values, reads URLSearchParams", () => {
    expect(parseListQuery({ q: "  Foo " }, opts).q).toBe("Foo");
    expect(parseListQuery({ sort: ["amount", "title"] }, opts).sort).toBe("amount");
    const p = parseListQuery(new URLSearchParams("sort=amount&dir=desc&cursor=c1"), opts);
    expect(p).toMatchObject({ sort: "amount", dir: "desc", cursor: "c1" });
  });
});

describe("cursors", () => {
  test("round trip", () => {
    expect(decodeCursor(encodeCursor({ v: 5, id: "a" }))).toEqual({ v: 5, id: "a" });
    expect(decodeCursor(encodeCursor({ v: "x y", id: "b" }))).toEqual({ v: "x y", id: "b" });
    expect(decodeCursor(encodeCursor({ v: null, id: "c" }))).toEqual({ v: null, id: "c" });
  });
  test("bad or missing cursor is null", () => {
    expect(decodeCursor("%%%")).toBeNull();
    expect(decodeCursor(undefined)).toBeNull();
    expect(decodeCursor(btoa(JSON.stringify({ nope: 1 })))).toBeNull();
  });
});

describe("parseListQuery created range", () => {
  test("reads both ends", () => {
    const q = parseListQuery({ createdFrom: "2026-12-01", createdTo: "2026-12-17" }, opts);
    expect(q.createdFrom).toBe("2026-12-01");
    expect(q.createdTo).toBe("2026-12-17");
  });

  test("a bad date drops that end only", () => {
    const q = parseListQuery({ createdFrom: "2026-02-30", createdTo: "2026-12-17" }, opts);
    expect(q.createdFrom).toBeUndefined();
    expect(q.createdTo).toBe("2026-12-17");
  });

  test("a reversed range drops both ends", () => {
    const q = parseListQuery({ createdFrom: "2026-12-17", createdTo: "2026-12-01" }, opts);
    expect(q.createdFrom).toBeUndefined();
    expect(q.createdTo).toBeUndefined();
  });
});
