/**
 * @file command-search.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests fetchCommandSearch: it encodes the text, passes the query signal, and fails on a bad status.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { fetchCommandSearch } from "@/lib/query/command-search";

afterEach(() => vi.unstubAllGlobals());

describe("fetchCommandSearch", () => {
  test("passes signal and encodes q", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ groups: [{ kind: "k", title: "K", results: [] }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { signal } = new AbortController();
    const groups = await fetchCommandSearch("a b&c", signal);
    expect(fetchMock).toHaveBeenCalledWith("/api/command-search?q=a%20b%26c", { signal });
    expect(groups).toEqual([{ kind: "k", title: "K", results: [] }]);
  });

  test("throws on a bad status", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
    await expect(fetchCommandSearch("a", new AbortController().signal)).rejects.toThrow("500");
  });
});
