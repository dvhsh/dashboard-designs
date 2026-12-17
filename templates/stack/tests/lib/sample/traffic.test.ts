/**
 * @file traffic.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the sample traffic: thirty consecutive UTC days of whole, non-negative counts.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { getTraffic } from "@/lib/sample/traffic";

describe("getTraffic", () => {
  test("thirty consecutive days of whole counts", async () => {
    const rows = await getTraffic();
    expect(rows).toHaveLength(30);
    rows.forEach((row, i) => {
      if (i > 0)
        expect(Date.parse(String(row.day)) - Date.parse(String(rows[i - 1]?.day))).toBe(86_400_000);
      for (const key of ["visits", "returning"]) {
        expect(Number.isInteger(row[key])).toBe(true);
        expect(row[key]).toBeGreaterThanOrEqual(0);
      }
    });
  });
});
