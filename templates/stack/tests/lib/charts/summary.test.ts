/**
 * @file summary.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the chart summary sentence: rise, fall, flat, one point, zero start, gaps, several series, no data.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import type { ChartRow } from "@/lib/charts/series";
import { summarize } from "@/lib/charts/summary";
import { english } from "../../_helpers/i18n";

/** Summarise in English, as the default locale does. */
const sum = (s: Parameters<typeof summarize>[0]) => summarize(s, english("charts.summary"));

const spec = (data: ChartRow[], series = ["revenue"]) => ({
  data,
  xKey: "day",
  series,
  format: "number" as const,
  xFormat: "day" as const,
});

describe("summarize", () => {
  test("a rise names the change, the span and the high", () => {
    expect(
      sum(
        spec([
          { day: "2026-12-01", revenue: 1000 },
          { day: "2026-12-09", revenue: 4200 },
          { day: "2026-12-17", revenue: 1120 },
        ]),
      ),
    ).toBe("Revenue rose 12% from Dec 1 to Dec 17; high 4,200 on Dec 9, low 1,000 on Dec 1.");
  });

  test("a fall", () => {
    expect(
      sum(
        spec([
          { day: "2026-12-01", revenue: 200 },
          { day: "2026-12-02", revenue: 100 },
        ]),
      ),
    ).toBe("Revenue fell 50% from Dec 1 to Dec 2; high 200 on Dec 1, low 100 on Dec 2.");
  });

  test("flat", () => {
    expect(
      sum(
        spec([
          { day: "2026-12-01", revenue: 5 },
          { day: "2026-12-02", revenue: 5 },
        ]),
      ),
    ).toBe("Revenue held at 5 from Dec 1 to Dec 2.");
  });

  test("one point", () => {
    expect(sum(spec([{ day: "2026-12-01", revenue: 5 }]))).toBe("Revenue was 5 on Dec 1.");
  });

  test("a zero start gives no percent", () => {
    expect(
      sum(
        spec([
          { day: "2026-12-01", revenue: 0 },
          { day: "2026-12-02", revenue: 5 },
        ]),
      ),
    ).toBe("Revenue rose from 0 to 5 from Dec 1 to Dec 2; high 5 on Dec 2, low 0 on Dec 1.");
  });

  test("missing and NaN values are skipped", () => {
    expect(
      sum(
        spec([
          { day: "2026-12-01", revenue: null },
          { day: "2026-12-02", revenue: 5 },
          { day: "2026-12-03", revenue: Number.NaN },
          { day: "2026-12-04" },
        ]),
      ),
    ).toBe("Revenue was 5 on Dec 2.");
  });

  test("one sentence per series; a series with no values says so", () => {
    expect(
      sum(
        spec(
          [
            { day: "2026-12-01", revenue: 5, refunds: null },
            { day: "2026-12-02", revenue: 5, refunds: null },
          ],
          ["revenue", "refunds"],
        ),
      ),
    ).toBe("Revenue held at 5 from Dec 1 to Dec 2. Refunds has no data.");
  });

  test("no rows", () => {
    expect(sum(spec([]))).toBe("No data");
  });
});
