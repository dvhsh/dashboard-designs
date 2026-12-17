/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests GET /api/command-search: empty text returns no groups, a query returns capped groups, an aborted request is 499.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { GET } from "@/app/api/command-search/route";

const get = (q: string, signal?: AbortSignal) =>
  GET(new Request(`http://x/api/command-search?q=${encodeURIComponent(q)}`, { signal }));

describe("GET /api/command-search", () => {
  test("empty q returns no groups", async () => {
    const res = await get("  ");
    expect(await res.json()).toEqual({ groups: [] });
  });

  test("a query returns groups of at most 5", async () => {
    const res = await get("item");
    const { groups } = (await res.json()) as { groups: { results: unknown[] }[] };
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) expect(g.results.length).toBeLessThanOrEqual(5);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  test("abort is 499", async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    expect((await get("item", ctrl.signal)).status).toBe(499);
  });
});
