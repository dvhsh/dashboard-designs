---
name: dashboard-charts
description: Use when adding or reviewing a chart in a dashboard-designs app - a line, area or bar chart, a sparkline, chart colours, a legend, a tooltip, or what a screen reader gets from a chart - or when recharts shows up in first-load JS, a chart has no way to reach its numbers, series colours are hard-coded or fail contrast, a legend is colour only, or a chart jumps when it loads. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-streaming, dashboard-polish, dashboard-pages, dashboard-email, dashboard-auth-methods, dashboard-principles, dashboard-a11y, dashboard-mdx and dashboard-i18n. Triggers on "chart", "graph", "plot", "recharts", "sparkline", "trend", "time series", "legend", "tooltip", "series colour", "palette", "data viz", "visualisation".
---

# Dashboard charts

Every chart is a figure that reads without the drawing: a title, one summary sentence per series, and the data as a table behind **Show data**, all rendered on the server. The drawing is recharts, loaded on demand so it never weighs on a route's first load, coloured only from chart tokens that pass 3:1 in light and dark. `tests/architecture/rules/charts.ts` fails recharts outside an `-impl` file and an `-impl` file loaded without `next/dynamic`. Never add an allowlist entry for a chart rule.

| File | Use |
|---|---|
| `src/app/theme.css` | `--color-chart-1…6` categorical, `--color-chart-seq-1…5` sequential, `--color-chart-div-neg`, `-mid`, `-pos` diverging |
| `src/constants/charts.ts` | `CHART_SERIES_MAX` (6), `CHART_HEIGHT` (240), `SPARKLINE_HEIGHT` (28) |
| `src/lib/charts/format.ts` | `ChartFormat` (`number`, `compact`, `percent` from a 0 to 1 ratio, `currency`, `duration` from ms) and `XFormat` (`category`, `day`, `hour`, `month`; dates in UTC) |
| `src/lib/charts/series.ts` | `ChartRow`, `ChartSpec`, `seriesConfig` (labels and token colours in order) |
| `src/lib/charts/summary.ts`, `table.ts` | `summarize(spec)` and `toTable(spec)`: what the figure prints |
| `src/lib/charts/contrast.ts` | colour maths; `tests/lib/charts/contrast.test.ts` holds every token to 3:1 on `surface-1` |
| `src/components/shared/charts/line-chart.tsx`, `area-chart.tsx`, `bar-chart.tsx` | the charts to use |
| `src/components/shared/charts/sparkline.tsx` | a decorative trend line beside a number |
| `src/components/shared/charts/chart-figure.tsx`, `chart-table.tsx`, `chart-legend.tsx` | the figure, the fallback table and the legend |
| `src/components/shared/charts/*-impl.tsx` | the only files that import recharts |
| `src/components/shared/overview-traffic.tsx` | the sample: two series on an area chart |

## 1. Which chart

| Question | Chart |
|---|---|
| How did it move over time? | `LineChart`; `AreaChart` when the total under the line matters |
| What makes up the total over time? | `AreaChart stacked` |
| How do categories compare? | `BarChart`; `horizontal` when labels are long or there are more than about 8 |
| What is each part of the whole? | `BarChart stacked` (a single bar) or a table. No pies: angles are hard to compare |
| Is it going up? (beside a number) | `Sparkline` |
| One number now | a stat card, not a chart |

At most six series: the figure throws past `CHART_SERIES_MAX` while the page renders on the server. More: keep the top five and sum the rest as "Other", or draw small multiples, one chart per series.

Two series on very different scales (visits and signups) flatten the smaller one to a line on the axis. Give each its own chart.

## 2. Drawing one

```tsx
<Card>
  <LineChart
    title="Revenue"
    description="Paid invoices, by day"
    data={rows}                 // [{ day: "2026-12-01", revenue: 4200, refunds: 120 }, …]
    xKey="day"
    xFormat="day"
    series={["revenue", "refunds"]}
    labels={{ revenue: "Revenue", refunds: "Refunds" }}
    format="currency"
  />
</Card>
```

- Pages are server components; pass plain rows. `format` and `xFormat` are keys, not functions, because functions cannot cross to the client.
- Values that are `null`, missing or `NaN` are gaps: the line breaks, the summary skips them and the table shows "–".
- Timestamps without a zone (`2026-12-17 14:00:00`, as Workers Analytics Engine sends them) are UTC. Send ISO strings; the server and the browser then print the same label.
- `percent` wants a ratio (0.12 prints 12%); `duration` wants milliseconds. Convert at the call site (`seconds * 1000`), never in a formatter.
- No data gives "No data yet" in the chart's height, so the page does not jump when it fills.

## 3. Colour

- Series take `--color-chart-1`, `-2`, … in the order of `series`. Keep the order stable across a page: the same metric gets the same colour on every chart.
- Sequential (`seq-1` light to `seq-5` strong) is for one measure in steps, such as a heat map cell. Diverging is for above and below a midpoint, such as change against target.
- Never write a colour literal; `raw-colors` fails it. To change the palette, edit the tokens in `theme.css`; the contrast test fails any categorical colour, `seq-5`, `div-neg` or `div-pos` under 3:1 on `surface-1` in either mode, and neighbouring categorical colours too close to tell apart.
- Colour never carries meaning alone: the legend names each series, the tooltip names each value, the table names each column.

## 4. Legend and tooltip

- The legend shows when there are two or more series. Each entry is a toggle button (`aria-pressed`) with its swatch and label. The last visible series cannot be hidden; its button says so (`aria-disabled`).
- Hiding a series changes only the drawing. The summary and table always cover every series.
- The tooltip shows on hover and on keyboard focus: tab to the chart, then use the arrow keys (recharts' accessibility layer). It names the x value and each series with its formatted value.

## 5. What a screen reader gets

- The `<figure>` caption holds the title, the description and `summarize`'s sentence ("Revenue rose 12% from Dec 1 to Dec 17; high 4,200 on Dec 9, low 1,000 on Dec 1."). Write titles that name the measure and the window.
- **Show data** opens a real table: a header row, one row per x, every row, scrolling past the chart's height with the header in view. It stacks into labelled cards on phones.
- The drawing's name is "<title> chart" and its description points to **Show data**.
- A `Sparkline` is `aria-hidden` and never focusable. The number beside it, and its label, carry the meaning.

## 6. Loading

- Only `src/components/shared/charts/*-impl.tsx` imports recharts (`chart-imports`), and a chart `-impl` file is loaded with `next/dynamic` and `ssr: false` (`chart-lazy`; `import type` and other features' `-impl` files are fine). The figure, summary and table render on the server with no chart code.
- The legend renders at once; while the drawing loads, a skeleton fills its reserved height, so nothing shifts (CLS).
- A new chart type: add `x-chart-impl.tsx` beside `cartesian-chart-impl.tsx`, a `"use client"` wrapper with `dynamic(() => import("./x-chart-impl")…)`, and a server `XChart` that wraps it in `ChartFigure`.
- Animation is off under `prefers-reduced-motion: reduce`.

## Check a page

```bash
bun run test tests/architecture tests/lib/charts
bun run bench:a11y && bun run bench:mobile
```

Then load the page with the network throttled: the title, summary and **Show data** are there before the drawing, and the drawing does not move the content below it. Tab to the chart and use the arrow keys. Toggle each legend entry. Switch to dark mode, then turn on reduced motion. With VoiceOver or NVDA on, read the figure: the summary and the table give every number.
