/**
 * @file route.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The records export: the list's own query, every page of it, as a CSV download.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { GET } from "@/app/api/records/export/route";
import { parseCsv } from "@/lib/csv/parse";
import { resetRecords } from "@/lib/sample/records-data";

beforeEach(resetRecords);

const exported = async (qs: string) => {
  const res = await GET(new Request(`http://x/api/records/export?${qs}`));
  return { res, csv: parseCsv(await res.text()) };
};

describe("GET /api/records/export", () => {
  test("a download with the list's columns", async () => {
    const { res, csv } = await exported("");
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toMatch(
      /^attachment; filename="records-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(csv.header).toEqual(["title", "kind", "amount", "createdAt"]);
    expect(csv.rows).toHaveLength(2000);
  });

  test("the filters hold across every page, sorted as the list is", async () => {
    const { csv } = await exported("q=invoice&sort=amount&dir=asc&size=10&page=3");
    expect(csv.rows).toHaveLength(400);
    for (const r of csv.rows) expect(r.cells[0]?.toLowerCase()).toContain("invoice");
    const amounts = csv.rows.map((r) => Number(r.cells[2]));
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
  });
});
