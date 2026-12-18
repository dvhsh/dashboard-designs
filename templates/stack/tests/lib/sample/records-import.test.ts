/**
 * @file records-import.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The server's own check of imported rows: every row valid or none written, and never more than the cap.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { parseListQuery } from "@/lib/data-views/paging";
import { RECORDS_LIST } from "@/lib/query/records";
import { listRecords, resetRecords } from "@/lib/sample/records-data";
import { importRecords, MAX_IMPORT_ROWS } from "@/lib/sample/records-import";

beforeEach(resetRecords);

const total = () =>
  listRecords(parseListQuery({}, RECORDS_LIST), new AbortController().signal).total;
const row = { title: "Imported", kind: "Invoice", amount: 12.5 };

describe("importRecords", () => {
  test("valid rows are added, createdAt defaulting to now", () => {
    expect(importRecords([row, { ...row, createdAt: "2026-02-01" }])).toEqual({
      ok: true,
      added: 2,
    });
    expect(total()).toBe(2002);
  });

  test("one bad row refuses all of them", () => {
    expect(importRecords([row, { ...row, kind: "Nope" }])).toEqual({
      ok: false,
      error: "records.import.invalid",
    });
    expect(total()).toBe(2000);
  });

  test("more than the cap is refused", () => {
    expect(importRecords(Array.from({ length: MAX_IMPORT_ROWS + 1 }, () => row)).ok).toBe(false);
    expect(total()).toBe(2000);
  });

  test("a formula-looking title stays plain text", () => {
    importRecords([{ ...row, title: "=HYPERLINK(1)" }]);
    const found = listRecords(
      parseListQuery({ q: "hyperlink" }, RECORDS_LIST),
      new AbortController().signal,
    );
    expect(found.rows[0]?.title).toBe("=HYPERLINK(1)");
  });
});
