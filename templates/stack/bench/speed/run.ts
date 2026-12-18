/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Speed bench: cold and warm TTFB and LCP per route, and click-to-content (a sidebar click until main stops changing), as medians of SPEED_RUNS loads. Writes bench/results/speed-latest.json. --compare fails on a regression against bench/speed/baseline.json; --capture writes that baseline. Usage: bun run bench:speed [--build] [--compare | --capture].
 * @whererun [SERVER]
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { type Browser, chromium, type Page } from "playwright";
import { BENCH_SIZES, SPEED_RUNS } from "@/constants/mobile";
import { prepareContext, startApp } from "../lib/app";
import { benchRoutes } from "../lib/routes";
import { say } from "../lib/say";
import { type ContentChange, contentSettled } from "../lib/settle";
import { compareSpeed, loadBaseline, METRICS, type Metric, type SpeedResult } from "../lib/speed";
import { median } from "../lib/stats";

const LATEST = "bench/results/speed-latest.json";
const BASELINE = "bench/speed/baseline.json";
const QUIET_MS = 150;
const DESKTOP = BENCH_SIZES.find((size) => size.name === "desktop") ?? BENCH_SIZES[0];

/** TTFB and LCP of the page as loaded, LCP read one second after load. */
const vitals = (page: Page): Promise<{ ttfb: number; lcp: number }> =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
        let lcp = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) lcp = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        setTimeout(() => resolve({ ttfb: nav.responseStart, lcp }), 1000);
      }),
  );

const SETTLE_TIMEOUT_MS = 10_000;

/**
 * Time from a sidebar click on `route` until `main` on that route has not changed for QUIET_MS,
 * or undefined when the sidebar has no link to it or it never settles.
 */
const clickToContent = async (page: Page, route: string): Promise<number | undefined> => {
  const link = page.locator(`nav[aria-label="Main"] a[href="${route}"]`).first();
  if (!(await link.isVisible())) return undefined;
  const start = await page.evaluate(() => {
    const w = window as unknown as { __changes: ContentChange[] };
    w.__changes = [];
    const inMain = (n: Node) => (n instanceof Element ? n : n.parentElement)?.closest("main");
    new MutationObserver((records) => {
      // A change inside main, or a new main replacing the old one.
      if (records.some((r) => inMain(r.target) || [...r.addedNodes].some(inMain)))
        w.__changes.push({ t: performance.now(), path: location.pathname });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    return performance.now();
  });
  await link.click();
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const { changes, now } = await page.evaluate(() => ({
      changes: (window as unknown as { __changes: ContentChange[] }).__changes,
      now: performance.now(),
    }));
    const settled = contentSettled(start, changes, route, now, QUIET_MS);
    if (settled !== null) return settled;
    await page.waitForTimeout(50);
  }
  return undefined;
};

const measure = async (browser: Browser, url: string, route: string, from: string | undefined) => {
  const samples: Record<Metric, number[]> = Object.fromEntries(
    METRICS.map((m) => [m, []]),
  ) as never;
  for (let run = 0; run < SPEED_RUNS; run++) {
    const context = await browser.newContext({
      viewport: { width: DESKTOP.width, height: DESKTOP.height },
    });
    await prepareContext(context, url);
    const page = await context.newPage();
    await page.goto(`${url}${route}`, { waitUntil: "load" });
    const cold = await vitals(page);
    await page.reload({ waitUntil: "load" });
    const warm = await vitals(page);
    samples.ttfbCold.push(cold.ttfb);
    samples.lcpCold.push(cold.lcp);
    samples.ttfbWarm.push(warm.ttfb);
    samples.lcpWarm.push(warm.lcp);
    if (from) {
      await page.goto(`${url}${from}`, { waitUntil: "networkidle" });
      const ms = await clickToContent(page, route);
      if (ms !== undefined) samples.clickToContent.push(ms);
    }
    await context.close();
  }
  // A route with no nav link to click has no click-to-content sample: that metric is left out.
  return Object.fromEntries(
    METRICS.filter((m) => samples[m].length > 0).map((m) => [m, Math.round(median(samples[m]))]),
  ) as Record<Metric, number>;
};

const write = (path: string, data: SpeedResult) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
};

const main = async () => {
  const compare = process.argv.includes("--compare");
  const baseline = compare ? loadBaseline(BASELINE) : null;
  if (compare && !baseline) {
    say(
      `No ${BASELINE}. Capture one on purpose, in its own commit:\n  bun run bench:speed --build --capture`,
    );
    process.exit(1);
  }
  const app = await startApp({ build: process.argv.includes("--build") });
  const browser = await chromium.launch();
  const result: SpeedResult = {};
  try {
    const routes = benchRoutes();
    for (const route of routes) {
      result[route] = await measure(
        browser,
        app.url,
        route,
        routes.find((r) => r !== route),
      );
      say(route, result[route]);
    }
  } finally {
    await browser.close();
    await app.stop();
  }
  write(LATEST, result);
  if (process.argv.includes("--capture")) {
    write(BASELINE, result);
    say(`Wrote ${BASELINE}. Commit it alone, saying why.`);
  }
  if (!baseline) return;
  const regressions = compareSpeed(result, baseline);
  for (const line of regressions) say(`REGRESSION ${line}`);
  say(regressions.length ? `\n${regressions.length} regressions` : "\nno regressions");
  process.exit(regressions.length ? 1 : 0);
};

await main();
