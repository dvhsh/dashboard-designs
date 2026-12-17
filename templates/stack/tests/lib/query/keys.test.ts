/**
 * @file keys.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the query keys: one search query, however it is typed, is one cache entry.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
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
});
