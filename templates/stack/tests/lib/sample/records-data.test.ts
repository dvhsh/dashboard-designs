/**
 * @file records-data.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the sample records: offset pages, clamping, search, stable sort on ties, and keyset walks.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { encodeCursor, type ListQuery, parseListQuery } from "@/lib/data-views/paging";
import {
  addRecords,
  deleteRecord,
  listRecords,
  listRecordsByCursor,
  RECORD_SORTS,
  resetRecords,
  type SampleRecord,
} from "@/lib/sample/records-data";

const q = (raw: Record<string, string> = {}): ListQuery =>
  parseListQuery(raw, { sorts: RECORD_SORTS, defaultSort: "createdAt", defaultDir: "desc" });
const live = () => new AbortController().signal;

describe("listRecords", () => {
  test("first page of 2,000", () => {
    const page = listRecords(q(), live());
    expect(page.rows).toHaveLength(25);
    expect(page.total).toBe(2000);
    expect(page.page).toBe(1);
  });
  test("a page past the end is clamped to the last page", () => {
    const page = listRecords(q({ page: "999" }), live());
    expect(page.page).toBe(80);
    expect(page.rows.length).toBeGreaterThan(0);
  });
  test("q filters titles, case ignored, and the total follows", () => {
    const page = listRecords(q({ q: "INVOICE" }), live());
    expect(page.total).toBe(400);
    for (const r of page.rows) expect(r.title.toLowerCase()).toContain("invoice");
  });
  test("q matches every word in any order, accents ignored", () => {
    const page = listRecords(q({ q: "Invoice 1990" }), live());
    expect(page.rows.map((r) => r.title)).toContain("Invoice record 1990");
    for (const r of page.rows) expect(r.title).toMatch(/invoice.*1990/i);
    expect(listRecords(q({ q: "1990 ÍNVOICE" }), live()).total).toBe(page.total);
  });
  test("no matches is an empty first page", () => {
    expect(listRecords(q({ q: "zzz", page: "3" }), live())).toMatchObject({
      rows: [],
      total: 0,
      page: 1,
    });
  });
  test("ties sort by id, so pages never overlap", () => {
    const a = listRecords(q({ sort: "amount", dir: "asc" }), live()).rows;
    const b = listRecords(q({ sort: "amount", dir: "asc", page: "2" }), live()).rows;
    const ids = new Set(a.map((r) => r.id));
    for (const r of b) expect(ids.has(r.id)).toBe(false);
    expect(a[0].amount).toBe(a[1].amount);
    expect(a[0].id < a[1].id).toBe(true);
  });
  test("aborted signal throws", () => {
    const c = new AbortController();
    c.abort();
    expect(() => listRecords(q(), c.signal)).toThrow();
  });
});

describe("listRecordsByCursor", () => {
  test("walking next visits every row once, across ties", () => {
    const seen = new Set<string>();
    let cursor: string | null = null;
    let pages = 0;
    do {
      const raw: Record<string, string> = { sort: "amount", size: "100" };
      if (cursor) raw.cursor = cursor;
      const page = listRecordsByCursor(q(raw), live());
      for (const r of page.rows as SampleRecord[]) {
        expect(seen.has(r.id)).toBe(false);
        seen.add(r.id);
      }
      cursor = page.nextCursor;
      pages++;
    } while (cursor && pages < 100);
    expect(seen.size).toBe(2000);
  });
  test("before from page 2 returns page 1", () => {
    const one = listRecordsByCursor(q({ sort: "amount" }), live());
    expect(one.prevCursor).toBeNull();
    const two = listRecordsByCursor(q({ sort: "amount", cursor: one.nextCursor ?? "" }), live());
    const back = listRecordsByCursor(q({ sort: "amount", before: two.prevCursor ?? "" }), live());
    expect(back.rows.map((r) => r.id)).toEqual(one.rows.map((r) => r.id));
  });
  test("a cursor whose value does not fit the sort gives the first page", () => {
    const first = listRecordsByCursor(q({ sort: "amount" }), live());
    const wrong = encodeCursor({ v: "zzz", id: "rec-0001" });
    expect(listRecordsByCursor(q({ sort: "amount", cursor: wrong }), live()).rows).toEqual(
      first.rows,
    );
  });
  test("a bad cursor gives the first page", () => {
    const first = listRecordsByCursor(q(), live());
    expect(listRecordsByCursor(q({ cursor: "%%%" }), live()).rows).toEqual(first.rows);
  });
});

describe("deleteRecord and resetRecords", () => {
  test("delete removes the row and lowers the total; reset brings it back", () => {
    expect(deleteRecord("rec-0000")).toBe(true);
    expect(deleteRecord("rec-0000")).toBe(false);
    const after = listRecords(q({ q: "record 0", sort: "title", dir: "asc" }), live());
    expect(after.rows.map((r) => r.id)).not.toContain("rec-0000");
    expect(listRecords(q(), live()).total).toBe(1999);
    resetRecords();
    expect(listRecords(q(), live()).total).toBe(2000);
  });

  test("an unknown id is false", () => {
    expect(deleteRecord("nope")).toBe(false);
  });
});

describe("listRecords created range", () => {
  // Sample rows are hourly from 2026-01-01T00:00Z.
  test("To includes the whole last day in UTC and nothing after", () => {
    const page = listRecords(q({ createdTo: "2026-01-01", size: "50" }), live());
    expect(page.total).toBe(24);
    for (const r of page.rows) expect(r.createdAt < "2026-01-02T00:00:00.000Z").toBe(true);
    expect(page.rows.some((r) => r.createdAt === "2026-01-01T23:00:00.000Z")).toBe(true);
  });

  test("one day from both ends", () => {
    const page = listRecords(q({ createdFrom: "2026-01-02", createdTo: "2026-01-02" }), live());
    expect(page.total).toBe(24);
  });

  test("From alone filters only the start", () => {
    expect(listRecords(q({ createdFrom: "2026-03-25" }), live()).total).toBe(8);
  });

  test("the keyset list filters too", () => {
    const page = listRecordsByCursor(q({ createdTo: "2026-01-01", size: "50" }), live());
    expect(page.rows).toHaveLength(24);
    expect(page.nextCursor).toBeNull();
  });
});

describe("addRecords", () => {
  test("adds rows with fresh ids, and they list", () => {
    resetRecords();
    const added = addRecords([
      { title: "Imported A", kind: "Invoice", amount: 5, createdAt: "2026-02-01T00:00:00.000Z" },
    ]);
    expect(added).toHaveLength(1);
    expect(added[0]?.id).toBeTruthy();
    expect(listRecords(q({ q: "imported" }), live()).total).toBe(1);
  });
});
