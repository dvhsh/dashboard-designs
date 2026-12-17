/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accessibility audit: axe-core WCAG 2.0, 2.1 and 2.2 A and AA rules on every route at phone and desktop, with and without reduced motion, plus one h1 and no skipped heading levels. Any finding fails. Usage: bun run bench:a11y [--build].
 * @whererun [SERVER]
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium, type Page } from "playwright";
import { BENCH_SIZES } from "@/constants/mobile";
import { benchCookies, startApp } from "../lib/app";
import { benchRoutes } from "../lib/routes";
import { say } from "../lib/say";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const SIZES = BENCH_SIZES.filter((size) => size.name !== "tablet");

type AxeResult = { violations: { id: string; help: string; nodes: { target: string[] }[] }[] };

const axeFindings = async (page: Page): Promise<string[]> => {
  await page.addScriptTag({ content: AXE });
  const result = await page.evaluate(
    (tags) =>
      (window as unknown as { axe: { run: (o: unknown) => Promise<unknown> } }).axe.run({
        runOnly: { type: "tag", values: tags },
      }),
    TAGS,
  );
  return (result as AxeResult).violations.flatMap((v) =>
    v.nodes.map((node) => `${v.id}: ${v.help} (${node.target.join(" > ")})`),
  );
};

const headingFindings = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const levels = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")]
      .filter((h) => h.getClientRects().length > 0)
      .map((h) => Number(h.tagName[1]));
    const out: string[] = [];
    const ones = levels.filter((l) => l === 1).length;
    if (ones !== 1) out.push(`${ones} h1 elements, expected 1`);
    levels.forEach((level, i) => {
      const before = levels[i - 1] ?? 0;
      if (level > before + 1) out.push(`heading jumps from h${before} to h${level}`);
    });
    return out;
  });

const main = async () => {
  const app = await startApp({ build: process.argv.includes("--build") });
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const route of benchRoutes()) {
      for (const size of SIZES) {
        for (const reducedMotion of ["no-preference", "reduce"] as const) {
          const context = await browser.newContext({
            viewport: { width: size.width, height: size.height },
            isMobile: size.touch,
            hasTouch: size.touch,
            reducedMotion,
          });
          await context.addCookies(benchCookies(app.url));
          const page = await context.newPage();
          await page.goto(`${app.url}${route}`, { waitUntil: "networkidle" });
          const found = [...(await axeFindings(page)), ...(await headingFindings(page))];
          await context.close();
          if (found.length) failed++;
          const label = `${size.name.padEnd(7)} ${reducedMotion === "reduce" ? "reduced " : "        "} ${route}`;
          say(`${found.length ? "FAIL" : "ok  "} ${label}`);
          for (const finding of found) say(`       ${finding}`);
        }
      }
    }
  } finally {
    await browser.close();
    await app.stop();
  }
  say(failed ? `\n${failed} failing checks` : "\nno accessibility findings");
  process.exit(failed ? 1 : 0);
};

await main();
