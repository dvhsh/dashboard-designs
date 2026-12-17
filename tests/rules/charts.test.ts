/**
 * @file charts.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the chart checks: recharts only in -impl files, and -impl files only behind next/dynamic.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  checkChartImports,
  checkChartLazy,
} from "../../templates/stack/tests/architecture/rules/charts";
import { project } from "../_helpers/project";

const D = "src/components/shared/charts";
const paths = (vs: { path: string }[]) => vs.map((v) => v.path);

describe("chart rules", () => {
  test("recharts in impl files and impls behind dynamic pass", () => {
    const root = project({
      [`${D}/chart-impl.tsx`]: `import { ResponsiveContainer } from "recharts";`,
      [`${D}/area-chart-impl.tsx`]: `import { Area } from "recharts";\nimport { ChartContainer } from "./chart-impl";`,
      [`${D}/area-chart.tsx`]: `import dynamic from "next/dynamic";\nexport const AreaChart = dynamic(() => import("./area-chart-impl").then((m) => m.AreaChart), { ssr: false });`,
      "src/app/page.tsx": `import type { ChartRow } from "@/lib/charts/series";\nimport { AreaChart } from "@/components/shared/charts/area-chart";`,
    });
    expect([...checkChartImports(root), ...checkChartLazy(root)]).toEqual([]);
  });

  test("recharts outside an impl file fails", () => {
    const root = project({
      [`${D}/line-chart.tsx`]: `import { Line } from "recharts";`,
      "src/app/page.tsx": `import * as R from 'recharts';`,
      "src/components/x-impl.tsx": `import { Bar } from "recharts";`,
      "src/app/side.ts": `import "recharts";`,
    });
    expect(paths(checkChartImports(root)).sort()).toEqual([
      "src/app/page.tsx",
      "src/app/side.ts",
      `${D}/line-chart.tsx`,
      "src/components/x-impl.tsx",
    ]);
  });

  test("a static impl import from a non-impl file fails", () => {
    const root = project({
      [`${D}/line-chart.tsx`]: `import { LineChart } from "./line-chart-impl";`,
      "src/app/page.tsx": `import { Sparkline } from "@/components/shared/charts/sparkline-impl";`,
      [`${D}/index.ts`]: `export { CartesianChartImpl } from "./cartesian-chart-impl";`,
      [`${D}/bar-chart.tsx`]: `import { X } from "./x-impl.tsx";`,
    });
    expect(paths(checkChartLazy(root)).sort()).toEqual([
      "src/app/page.tsx",
      `${D}/bar-chart.tsx`,
      `${D}/index.ts`,
      `${D}/line-chart.tsx`,
    ]);
  });

  test("type-only impl imports and other features' -impl files pass", () => {
    const root = project({
      [`${D}/lazy.tsx`]: `import { type CartesianChartProps } from "./cartesian-chart-impl";\nimport type { X } from "./x-impl";`,
      "src/features/report/report.tsx": `import { Engine } from "./engine-impl";`,
    });
    expect(checkChartLazy(root)).toEqual([]);
  });
});
