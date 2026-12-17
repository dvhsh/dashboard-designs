/**
 * @file series.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the series config: palette order, labels, and the six-series limit.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { seriesConfig } from "@/lib/charts/series";

describe("seriesConfig", () => {
  test("colours follow the palette in order and labels default to the key", () => {
    expect(seriesConfig(["visits", "api_calls"], { visits: "Visitors" })).toEqual({
      visits: { label: "Visitors", color: "var(--color-chart-1)" },
      api_calls: { label: "Api calls", color: "var(--color-chart-2)" },
    });
  });

  test("more than six series throws", () => {
    expect(() => seriesConfig(["a", "b", "c", "d", "e", "f", "g"])).toThrow(/6/);
  });
});
