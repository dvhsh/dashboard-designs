/**
 * @file search-data.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the sample search: matching, the result cap, and stopping when aborted.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { SEARCH_RESULT_LIMIT } from "@/constants/performance";
import { searchSample } from "@/lib/sample/search-data";

describe("sample search", () => {
  test("matches case-insensitively and caps the results", () => {
    const all = searchSample("item", new AbortController().signal);
    expect(all).toHaveLength(SEARCH_RESULT_LIMIT);
    expect(
      searchSample("ITEM 7", new AbortController().signal).every((r) => /item 7/i.test(r.title)),
    ).toBe(true);
    expect(searchSample("zzz-none", new AbortController().signal)).toEqual([]);
  });

  test("throws the abort reason when aborted", () => {
    const c = new AbortController();
    c.abort(new Error("stop"));
    expect(() => searchSample("item", c.signal)).toThrow("stop");
  });
});
