# Charts: tokens, recharts wrappers, legends, accessible fallbacks

Approved by David 2026-12-17 ("approved, just get to building"). Recharts picked by David ("recharts for sure dude i love recharts"). Fifth skill of `2026-12-17-skills-roadmap.md`.

## Intent

A generated dashboard draws charts that look like one system in light and dark, never block the first paint, and give every reader the numbers: a keyboard or screen-reader user gets a summary sentence and a data table, not a silent SVG. Modelled on `cps-sh/dash` (`ui/chart.tsx` from shadcn, `utils/charts/series-config.ts`, `charts/*-impl.tsx` loaded through `next/dynamic`), moved onto our tokens, arrow functions and checks.

## Goals

- `skills/dashboard-charts/SKILL.md`: which chart for which question, colour tokens and when to use each scale, legends, tooltips, the figure-and-table fallback, lazy loading, empty and loading states, how to check a page.
- Template code in `src/components/shared/charts/` and `src/lib/charts/`.
- Chart colour tokens in `theme.css`, validated by a test.
- A sample chart on the overview page; the Cloudflare `/admin/metrics` charts move onto the same components.
- Architecture checks in `tests/architecture/rules/charts.ts`.

## Non-goals

- Pie and donut charts (SKILL.md says use a bar), maps, 3D, zoom and brush.
- Real-time streaming charts (`dashboard-streaming`).
- Chart export (PNG, CSV download).
- A chart builder UI.

## Anti-goals

- A chart whose numbers a screen reader cannot reach.
- A hex or `rgb()` colour in chart code; a series colour that fails 3:1 against its surface in either mode.
- recharts in the first-load JS of a route, or a chart that shifts layout when it loads.
- A legend that is only colour (no label), or a legend for a single series its title already names.
- A tooltip reachable only by hover.
- Animation that ignores `prefers-reduced-motion`.

## Approaches

- **recharts behind our wrappers, loaded lazily (picked by David).** Port of the cps shadcn primitive; series colours as CSS variables; each chart type a `*-impl.tsx` client file behind a `next/dynamic` boundary with a fixed-height skeleton.
- In-house SVG charts. Rejected by David: recharts preferred.
- Both (SVG for small, recharts for big). Rejected: two systems to teach.

## Design

| Part | File | Behaviour |
|---|---|---|
| Tokens | `src/app/theme.css` | `--color-chart-1` … `--color-chart-6` categorical (`light-dark(oklch…)`), `--color-chart-seq-1..5` one-hue sequential, `--color-chart-div-neg`, `--color-chart-div-mid`, `--color-chart-div-pos` diverging. Every categorical and the strong ends of the other scales are at least 3:1 against `surface-1` in light and dark (WCAG 1.4.11). |
| Limits | `src/constants/charts.ts` | `CHART_SERIES_MAX = 6` (more series: group the rest as "Other" or use small multiples), `CHART_HEIGHT` default, `CHART_TABLE_ROWS_MAX` (the fallback table pages past it). |
| Colour check | `src/lib/charts/contrast.ts` | Pure `oklchToSrgb`, `contrastRatio(a, b)`; a test parses `theme.css` and fails any chart token under 3:1 against `surface-1` in either mode, and any two adjacent categoricals too close to tell apart (ΔE floor; builder picks the metric). |
| Series config | `src/lib/charts/series.ts` | `seriesConfig(keys, labels?) => ChartConfig` assigns `var(--color-chart-n)` in order; throws past `CHART_SERIES_MAX`. |
| Summary | `src/lib/charts/summary.ts` | `summarize({ data, xKey, series, format }) => string`: one sentence per series, first and last value, change, high and low with their x ("Revenue rose 12% from Dec 1 to Dec 17; high 4,200 on Dec 9."). Empty data gives "No data". |
| Table | `src/lib/charts/table.ts` | `toTable({ data, xKey, series, format }) => { head, rows }` with formatted cells. |
| Primitive | `src/components/shared/charts/chart.tsx` | Port of cps `ui/chart.tsx`: `ChartContainer` (CSS variables per series, `ResponsiveContainer`, fixed height), `ChartTooltip`/`ChartTooltipContent` (tokens, tabular numbers), `accessibilityLayer` on so arrow keys move the tooltip. |
| Legend | `src/components/shared/charts/chart-legend.tsx` | Buttons with swatch and label, `aria-pressed`, toggle a series; the last visible series cannot be hidden. Hidden when there is one series. 44 px targets on touch (theme rule already). |
| Figure | `src/components/shared/charts/chart-figure.tsx` | Server component: `<figure>` with `<figcaption>` title, optional description, the summary sentence (visible, small), the chart slot, and `<details><summary>Show data</summary><table>` from `toTable`. The chart SVG is `aria-hidden` (summary and table carry the meaning) except for the keyboard tooltip layer. |
| Chart types | `src/components/shared/charts/{line,area,bar}-chart.tsx` + `*-impl.tsx`, `sparkline.tsx` | Public `LineChart`, `AreaChart` (stacked option), `BarChart` (grouped, stacked, horizontal) take `{ title, description?, data, xKey, series, labels?, format, height? }` and render `ChartFigure` around a `next/dynamic` (`ssr: false`) impl with a skeleton of the same height. `Sparkline` (no axes, no legend, `aria-hidden`, beside a number that carries the meaning). Empty data renders `EmptyMessage` in the same box. Animation off under reduced motion. `format` is a serializable key into shared formatters (functions cannot cross the server boundary). |
| Formatters | `src/lib/charts/format.ts` | `CHART_FORMATS`: `number`, `compact`, `percent`, `currency`, `duration`; `Intl` based. |
| Sample | overview page | One area chart of sample records over 30 days with two series, plus sparklines in the stat cards. |
| Cloudflare | `templates/target/cloudflare/src/app/admin/metrics/page.tsx` | `MetricsChart` goes; the page uses `LineChart`. |
| Dependency | `references/dependencies.md`, `package.json` template | `recharts` added. |

## Checks

- `checkChartImports`: `recharts` imported outside `src/components/shared/charts/` fails.
- `checkChartColors`: a hex, `rgb(`, `hsl(` or `oklch(` literal in `shared/charts/` or `lib/charts/` fails; use `var(--color-chart-…)`.
- `checkChartLazy`: an `*-impl.tsx` in `shared/charts/` imported anywhere but through `next/dynamic` fails, so recharts stays out of first-load JS.
- Unit tests: contrast maths and the token test, `seriesConfig` (order, overflow throws), `summarize` (rise, fall, flat, single point, empty, several series), `toTable`, formatters, legend toggle (last series stays), figure renders summary and table.
- Bench: `bench:a11y` and `bench:mobile` already cover the overview; the chart must pass both.

## Constraints

- Arrow functions, file headers, JSDoc, tests in `tests/` mirroring `src/`, no tests for markup or styling alone.
- New dependency only `recharts`.
- All four apps (pg, mongo, pgcf, d1) pass typecheck, lint, tests, `next build` (pg) and OpenNext build (d1); `bun run bench:a11y` and `bench:mobile` green on e2e-pg.
- No Cloudflare deploys.

## Left to the builder

Exact oklch values (within the contrast rule), skeleton look, tick density, grid style, tooltip layout, ΔE metric and floor, sample data shape.

## Verification

Plugin check; the four generated apps as above; bench a11y and mobile on e2e-pg. One review at the end.

## Settled after the builder check (Claude's calls)

- **Keyboard tooltips win over a silent SVG.** `accessibilityLayer` stays on; the chart SVG is not `aria-hidden` (a focusable node inside `aria-hidden` fails axe) and gets `aria-label="<title> chart. The numbers are in the table below."`. The figure row above about `aria-hidden` is replaced by this.
- **Every recharts file is an `-impl` file.** `Sparkline` uses recharts too, behind its own `next/dynamic` boundary with a fixed-size placeholder. The primitive and legend are `chart-impl.tsx` and `chart-legend-impl.tsx`. `checkChartLazy` becomes: a file that imports `recharts` must end in `-impl.tsx`; outside `shared/charts/` an `-impl` file may be imported only through `next/dynamic`; inside, only other `-impl` files import one statically.
- **The fallback table does not page.** It renders every row inside a scroll box with a fixed max height and a sticky header; `CHART_TABLE_ROWS_MAX` is dropped. Charts with that many points belong on a data-views table anyway.
- **X values get their own format.** A serializable `xFormat` key: `category` (default, as given), `day` ("Dec 1"), `hour` ("Dec 1, 14:00"), `month` ("Dec 2026"). `summarize` and `toTable` take it; the tick formatter uses it.
- **Units are fixed by the formatter.** `duration` takes milliseconds, `percent` a 0 to 1 ratio. The metrics migration passes values in those units and the shown numbers must match what the page shows today.
- **The legend changes the drawing only.** The summary and table always cover every series; hiding a line is a visual aid, not a filter.

## Review (2026-12-17)

Built as planned, with these changes: one `CartesianChartImpl` draws line, area and bar behind one `LazyCartesianChart` (no per-type impl files); impl exports end in `Impl` so file names match the component rule; there is no `checkChartColors`, because `raw-colors` already fails colour literals in all of `src/`; the legend is `chart-legend.tsx` on `Press` (no recharts import, so not an `-impl`); a timestamp with no zone (`2026-12-17 14:00:00`, as Analytics Engine sends it) is read as UTC; the overview's second series is returning visitors (signups were too small to read beside visits); `/admin/metrics` percentages drop a trailing `.0`.

Fixed after review, each with a test that failed first: the tooltip shows a missing value as "–", not "0"; more than six series throws in `ChartFigure` on the server render instead of later in the lazy drawing; the last visible legend toggle is `aria-disabled` and says why; `chart-imports` catches a bare `import "recharts"`; `chart-lazy` catches re-exports and `-impl.tsx` specifiers, passes inline `type` imports, and only judges chart `-impl` modules. The legend moved into the client wrapper so it renders before the drawing loads and the reserved height covers only the drawing (no shift); table row keys stay unique for repeated rows; the sparkline drops non-finite values; the drawing's description points to **Show data**.

No deferred minors.
