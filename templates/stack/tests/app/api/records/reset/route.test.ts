/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST /api/records/reset restores every sample record.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { POST } from "@/app/api/records/reset/route";
import { parseListQuery } from "@/lib/data-views/paging";
import { RECORDS_LIST } from "@/lib/query/records";
import { deleteRecord, listRecords } from "@/lib/sample/records-data";

/** POST the reset with these headers. */
const reset = (headers: Record<string, string> = {}) =>
  POST(new Request("http://localhost:3000/api/records/reset", { method: "POST", headers }));

describe("POST /api/records/reset", () => {
  test("204 and 2,000 rows again", async () => {
    deleteRecord("rec-0002");
    expect((await reset()).status).toBe(204);
    const page = listRecords(parseListQuery({}, RECORDS_LIST), new AbortController().signal);
    expect(page.total).toBe(2000);
  });

  test("403 from another site: a cross-site form cannot reset", async () => {
    deleteRecord("rec-0003");
    const res = await reset({ "sec-fetch-site": "cross-site", origin: "https://evil.test" });
    expect(res.status).toBe(403);
    const page = listRecords(parseListQuery({}, RECORDS_LIST), new AbortController().signal);
    expect(page.total).toBe(1999);
  });
});
