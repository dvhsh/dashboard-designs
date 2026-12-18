/**
 * @file chart-figure.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the chart figure: summary and data table from the spec, and an empty message instead of the drawing.
 * @whererun [CLIENT]
 */

import { describe, expect, test } from "vitest";
import { ChartFigure } from "@/components/shared/charts/chart-figure";
import type { ChartSpec } from "@/lib/charts/series";
import { summarize } from "@/lib/charts/summary";
import { toTable } from "@/lib/charts/table";
import { english } from "../../../_helpers/i18n";
import { render } from "../../../_helpers/render";

const spec: ChartSpec = {
  data: [
    { day: "2026-12-01", visits: 10 },
    { day: "2026-12-02", visits: 20 },
  ],
  xKey: "day",
  series: ["visits"],
  format: "number",
  xFormat: "day",
};

describe("ChartFigure", () => {
  test("shows the summary, the drawing and the data table", () => {
    const r = render(
      <ChartFigure title="Traffic" spec={spec} height={100}>
        <p>drawing</p>
      </ChartFigure>,
    );
    const text = r.container.textContent ?? "";
    expect(text).toContain(summarize(spec, english("charts.summary")));
    expect(text).toContain("drawing");
    const head = [...r.container.querySelectorAll("details th")].map((th) => th.textContent);
    expect(head).toEqual(toTable(spec).head);
    expect(r.container.querySelectorAll("details tbody tr")).toHaveLength(2);
    r.unmount();
  });

  test("more than six series fails on the server render, not later in the browser", () => {
    const series = ["a", "b", "c", "d", "e", "f", "g"];
    expect(() =>
      render(
        <ChartFigure title="Too many" spec={{ ...spec, series }} height={100}>
          <p>drawing</p>
        </ChartFigure>,
      ),
    ).toThrow(/6/);
  });

  test("empty data shows a message instead of the drawing", () => {
    const r = render(
      <ChartFigure title="Traffic" spec={{ ...spec, data: [] }} height={100}>
        <p>drawing</p>
      </ChartFigure>,
    );
    expect(r.container.textContent).toContain("No data yet");
    expect(r.container.textContent).not.toContain("drawing");
    expect(r.container.querySelector("details")).toBeNull();
    r.unmount();
  });
});
