/**
 * @file records.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the records query string (defaults left out) and that the fetch passes its signal.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { parseListQuery } from "@/lib/data-views/paging";
import { fetchRecords, RECORDS_LIST, recordsSearch } from "@/lib/query/records";

describe("recordsSearch", () => {
  test("defaults are left out", () => {
    expect(recordsSearch(parseListQuery({}, RECORDS_LIST))).toBe("");
  });
  test("set values are kept", () => {
    const q = parseListQuery(
      { q: "inv", sort: "amount", dir: "asc", page: "3", size: "50" },
      RECORDS_LIST,
    );
    expect(new URLSearchParams(recordsSearch(q))).toEqual(
      new URLSearchParams("q=inv&sort=amount&dir=asc&size=50&page=3"),
    );
  });
});

describe("fetchRecords", () => {
  afterEach(() => vi.unstubAllGlobals());
  test("passes the signal and returns the page", async () => {
    const page = { rows: [], total: 0, page: 1, size: 25 };
    const fetchMock = vi.fn(async () => Response.json(page));
    vi.stubGlobal("fetch", fetchMock);
    const signal = new AbortController().signal;
    expect(await fetchRecords(parseListQuery({ q: "a" }, RECORDS_LIST), signal)).toEqual(page);
    expect(fetchMock).toHaveBeenCalledWith("/api/records?q=a", { signal });
  });
});
