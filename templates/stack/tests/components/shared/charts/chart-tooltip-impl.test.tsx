/**
 * @file chart-tooltip-impl.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the chart tooltip: a gap in the data reads as a dash, never as zero.
 * @whererun [CLIENT]
 */

import { describe, expect, test } from "vitest";
import { ChartTooltipImpl } from "@/components/shared/charts/chart-tooltip-impl";
import { seriesConfig } from "@/lib/charts/series";
import { render } from "../../../_helpers/render";

describe("ChartTooltipImpl", () => {
  test("a null value is a dash and a number is formatted", () => {
    const r = render(
      <ChartTooltipImpl
        active
        label="2026-12-01"
        payload={
          [
            { dataKey: "visits", value: null },
            { dataKey: "returning", value: 1500 },
          ] as never
        }
        config={seriesConfig(["visits", "returning"])}
        format="compact"
        xFormat="day"
      />,
    );
    const text = r.container.textContent ?? "";
    expect(text).toContain("Dec 1");
    expect(text).toContain("Visits–");
    expect(text).not.toContain("Visits0");
    expect(text).toContain("1.5K");
    r.unmount();
  });
});
