/**
 * @file search.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests fetchSearch: it passes the signal through and fails on a bad status.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { fetchSearch } from "@/lib/query/search";

afterEach(() => vi.unstubAllGlobals());

describe("fetchSearch", () => {
  test("encodes the query and passes the signal", async () => {
    const fetch = vi.fn(async () => Response.json({ items: [{ id: "1", title: "a b" }] }));
    vi.stubGlobal("fetch", fetch);
    const signal = new AbortController().signal;
    expect(await fetchSearch("a b&c", signal)).toEqual([{ id: "1", title: "a b" }]);
    expect(fetch).toHaveBeenCalledWith("/api/search?q=a%20b%26c", { signal });
  });

  test("throws on a failed response", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
    await expect(fetchSearch("a", new AbortController().signal)).rejects.toThrow("500");
  });
});
