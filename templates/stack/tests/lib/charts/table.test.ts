/**
 * @file table.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the chart data table: labelled header, formatted cells, a dash for gaps.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { toTable } from "@/lib/charts/table";

describe("toTable", () => {
  test("header uses labels, cells are formatted, gaps are a dash", () => {
    expect(
      toTable({
        data: [
          { day: "2026-12-01", visits: 1500, signups: 3 },
          { day: "2026-12-02", visits: null, signups: 4 },
        ],
        xKey: "day",
        series: ["visits", "signups"],
        labels: { visits: "Visitors" },
        format: "compact",
        xFormat: "day",
      }),
    ).toEqual({
      head: ["Day", "Visitors", "Signups"],
      rows: [
        ["Dec 1", "1.5K", "3"],
        ["Dec 2", "–", "4"],
      ],
    });
  });
});
