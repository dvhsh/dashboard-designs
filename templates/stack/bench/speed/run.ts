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
import { benchCookies, startApp } from "../lib/app";
import { benchRoutes } from "../lib/routes";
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

/** Time from a sidebar click on `route` until `main` has not changed for QUIET_MS. */
const clickToContent = async (page: Page, route: string): Promise<number> => {
  const link = page.locator(`nav[aria-label="Main"] a[href="${route}"]`).first();
  await page.evaluate((quiet) => {
    const w = window as unknown as { __settled: Promise<number>; __start: number };
    w.__settled = new Promise((resolve) => {
      let timer = 0;
      let last = 0;
      const arm = () => {
        last = performance.now();
        clearTimeout(timer);
        timer = window.setTimeout(() => resolve(last - w.__start), quiet);
      };
      new MutationObserver(arm).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      document.addEventListener(
        "click",
        () => {
          w.__start = performance.now();
          arm();
        },
        { capture: true, once: true },
      );
    });
  }, QUIET_MS);
  await link.click();
  return page.evaluate(() => (window as unknown as { __settled: Promise<number> }).__settled);
};

const measure = async (browser: Browser, url: string, route: string, from: string | undefined) => {
  const samples: Record<Metric, number[]> = Object.fromEntries(
    METRICS.map((m) => [m, []]),
  ) as never;
  for (let run = 0; run < SPEED_RUNS; run++) {
    const context = await browser.newContext({
      viewport: { width: DESKTOP.width, height: DESKTOP.height },
    });
    await context.addCookies(benchCookies(url));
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
      samples.clickToContent.push(await clickToContent(page, route));
    } else samples.clickToContent.push(0);
    await context.close();
  }
  return Object.fromEntries(METRICS.map((m) => [m, Math.round(median(samples[m]))])) as Record<
    Metric,
    number
  >;
};

const write = (path: string, data: SpeedResult) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
};

const main = async () => {
  const compare = process.argv.includes("--compare");
  const baseline = compare ? loadBaseline(BASELINE) : null;
  if (compare && !baseline) {
    console.log(
      `No ${BASELINE}. Capture one on purpose, in its own commit:\n  bun bench/speed/run.ts --capture`,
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
      console.log(route, result[route]);
    }
  } finally {
    await browser.close();
    await app.stop();
  }
  write(LATEST, result);
  if (process.argv.includes("--capture")) {
    write(BASELINE, result);
    console.log(`Wrote ${BASELINE}. Commit it alone, saying why.`);
  }
  if (!baseline) return;
  const regressions = compareSpeed(result, baseline);
  for (const line of regressions) console.log(`REGRESSION ${line}`);
  console.log(regressions.length ? `\n${regressions.length} regressions` : "\nno regressions");
  process.exit(regressions.length ? 1 : 0);
};

await main();
