/**
 * @file keys.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the query keys: one search query, however it is typed, is one cache entry.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { parseListQuery } from "@/lib/data-views/paging";
import { queryKeys } from "@/lib/query/keys";

describe("query keys", () => {
  test("search keys differ by trimmed lowercase query", () => {
    expect(queryKeys.search(" AB ")).toEqual(queryKeys.search("ab"));
    expect(queryKeys.search("ab")).not.toEqual(queryKeys.search("abc"));
  });

  test("commandSearch normalizes and differs from search", () => {
    expect(queryKeys.commandSearch(" AB ")).toEqual(queryKeys.commandSearch("ab"));
    expect(queryKeys.commandSearch("ab")).not.toEqual(queryKeys.search("ab"));
  });

  test("records keys come from the parsed query, so page 1 and no page share one entry", () => {
    const opts = { sorts: ["title"], defaultSort: "title" };
    expect(queryKeys.records(parseListQuery({}, opts))).toEqual(
      queryKeys.records(parseListQuery({ page: "1", q: " " }, opts)),
    );
    expect(queryKeys.records(parseListQuery({ page: "2" }, opts))).not.toEqual(
      queryKeys.records(parseListQuery({}, opts)),
    );
  });
});
