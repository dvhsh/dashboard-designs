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

describe("POST /api/records/reset", () => {
  test("204 and 2,000 rows again", async () => {
    deleteRecord("rec-0002");
    expect((await POST()).status).toBe(204);
    const page = listRecords(parseListQuery({}, RECORDS_LIST), new AbortController().signal);
    expect(page.total).toBe(2000);
  });
});
