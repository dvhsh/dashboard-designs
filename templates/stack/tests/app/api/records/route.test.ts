/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests GET /api/records: bad params fall back, abort is 499, no caching.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { GET } from "@/app/api/records/route";

const get = (qs: string, signal?: AbortSignal) =>
  GET(new Request(`http://x/api/records?${qs}`, { signal }));

describe("GET /api/records", () => {
  test("bad params fall back to defaults", async () => {
    const res = await get("size=7&page=x&sort=evil");
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      page: number;
      size: number;
      rows: unknown[];
      total: number;
    };
    expect(body).toMatchObject({ page: 1, size: 25, total: 2000 });
    expect(body.rows).toHaveLength(25);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
  test("abort is 499", async () => {
    const c = new AbortController();
    c.abort();
    expect((await get("", c.signal)).status).toBe(499);
  });
});
