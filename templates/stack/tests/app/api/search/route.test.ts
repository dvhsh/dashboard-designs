/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests GET /api/search: the result cap and an aborted request.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { GET } from "@/app/api/search/route";

describe("GET /api/search", () => {
  test("route caps at 500 and honours abort", async () => {
    const ok = await GET(new Request("http://x/api/search?q=item"));
    expect(ok.status).toBe(200);
    expect((await ok.json()).items).toHaveLength(500);

    const c = new AbortController();
    c.abort();
    const aborted = await GET(new Request("http://x/api/search?q=item", { signal: c.signal }));
    expect(aborted.status).toBe(499);
  });

  test("empty query returns no items", async () => {
    const res = await GET(new Request("http://x/api/search?q=%20"));
    expect((await res.json()).items).toEqual([]);
  });
});
