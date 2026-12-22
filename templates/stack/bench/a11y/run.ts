/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accessibility audit on every route at phone and desktop, with and without reduced motion: axe-core WCAG 2.0, 2.1 and 2.2 A and AA rules and the heading outline. On desktop also every input popover opened and scanned, the keyboard walk (normal and forced colors), text resize, text spacing and target size; at 320 px, reflow. Public pages run again signed out. Any finding fails. Usage: bun run bench:a11y [--build].
 * @whererun [SERVER]
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { type Browser, chromium, type Page } from "playwright";
import { BENCH_SIZES } from "@/constants/mobile";
import { BLOCKED_ROUTE, prepareContext, startApp } from "../lib/app";
import { headingFindings } from "../lib/headings";
import { walkFindings } from "../lib/keyboard";
import { clipFindings, REFLOW_VIEWPORT, reflowFinding } from "../lib/layout";
import { benchRoutes, PUBLIC_ROUTES } from "../lib/routes";
import { say } from "../lib/say";
import { spacingFindings } from "../lib/tap";
import type { A11yCheck } from "./checks";
import { clip, reflow, resizeText, spaceText, targets, walk } from "./probes";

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

/** Levels of the headings a screen reader hears: h1-h6 and role="heading", not hidden. */
const headingLevels = (page: Page): Promise<number[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')]
      .filter((h) => h.getClientRects().length > 0 && !h.closest('[aria-hidden="true"]'))
      .map((h) => Number(h.getAttribute("aria-level") ?? h.tagName[1] ?? 2)),
  );

type Options = {
  width: number;
  height: number;
  touch?: boolean;
  reducedMotion?: "no-preference" | "reduce";
  forcedColors?: "active" | "none";
};

const tag = (check: A11yCheck, findings: string[]) => findings.map((f) => `${check}: ${f}`);

/**
 * Opens a route in a fresh context, runs `probe`, and closes the context.
 * @param signedIn Add the bench session cookie (public pages run without it).
 */
const visit = async (
  browser: Browser,
  url: string,
  route: string,
  signedIn: boolean,
  o: Options,
  probe: (page: Page) => Promise<string[]>,
): Promise<string[]> => {
  const context = await browser.newContext({
    viewport: { width: o.width, height: o.height },
    isMobile: o.touch ?? false,
    hasTouch: o.touch ?? false,
    reducedMotion: o.reducedMotion ?? "no-preference",
    forcedColors: o.forcedColors ?? "none",
  });
  if (signedIn) await prepareContext(context, url);
  else await context.route(BLOCKED_ROUTE, (r) => r.abort());
  const page = await context.newPage();
  try {
    try {
      await page.goto(`${url}${route}`, { waitUntil: "networkidle" });
    } catch (error) {
      // One page that never settles is a finding, not the end of the run.
      return [`did not load: ${(error as Error).message.split("\n")[0]}`];
    }
    return await probe(page);
  } finally {
    await context.close();
  }
};

const scan = async (page: Page) => [
  ...tag("axe", await axeFindings(page)),
  ...tag("headings", headingFindings(await headingLevels(page))),
];

/** Opens each input popover (calendar, option list) in turn and scans it while open. */
const popovers = async (page: Page) => {
  const found: string[] = [];
  const triggers = page.locator("[data-a11y-open]");
  for (let i = 0; i < (await triggers.count()); i++) {
    await triggers.nth(i).click();
    const open = page.locator('[role="dialog"], [role="listbox"]');
    await open.first().waitFor();
    // Scan only once the pop-in has finished: mid-fade colours fail contrast at random.
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    found.push(...(await axeFindings(page)));
    await page.keyboard.press("Escape");
    // The next trigger must not find this popover still fading out.
    await open.first().waitFor({ state: "detached" });
  }
  return tag("popovers", found);
};

const keyboard = (forced: boolean) => async (page: Page) => {
  const { stops, expected } = await walk(page);
  return tag(forced ? "forced-colors" : "keyboard", walkFindings(stops, expected, { forced }));
};

const text = (check: "text-resize" | "text-spacing") => async (page: Page) => {
  await (check === "text-resize" ? resizeText(page) : spaceText(page));
  return tag(check, clipFindings(await clip(page)));
};

/** Every check for one route; desktop-only checks run once, not per motion setting. */
const checkRoute = async (browser: Browser, url: string, route: string, signedIn: boolean) => {
  let failed = 0;
  const report = (label: string, found: string[]) => {
    const unique = [...new Set(found)];
    if (unique.length) failed++;
    say(`${unique.length ? "FAIL" : "ok  "} ${label} ${route}${signedIn ? "" : " (signed out)"}`);
    for (const finding of unique) say(`       ${finding}`);
  };
  for (const size of SIZES) {
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      const o = { width: size.width, height: size.height, touch: size.touch, reducedMotion };
      report(
        `${size.name.padEnd(7)} ${reducedMotion === "reduce" ? "reduced " : "        "}`,
        await visit(browser, url, route, signedIn, o, scan),
      );
    }
  }
  const desktop = SIZES.find((size) => !size.touch) ?? SIZES[0];
  if (desktop) {
    const d = { width: desktop.width, height: desktop.height };
    report("keyboard        ", await visit(browser, url, route, signedIn, d, keyboard(false)));
    report(
      "forced-colors   ",
      await visit(browser, url, route, signedIn, { ...d, forcedColors: "active" }, keyboard(true)),
    );
    report("popovers        ", await visit(browser, url, route, signedIn, d, popovers));
    report("text-resize     ", await visit(browser, url, route, signedIn, d, text("text-resize")));
    report("text-spacing    ", await visit(browser, url, route, signedIn, d, text("text-spacing")));
    report(
      "target-size     ",
      await visit(browser, url, route, signedIn, d, async (page) =>
        tag("target-size", spacingFindings(await targets(page))),
      ),
    );
  }
  report(
    "reflow          ",
    await visit(browser, url, route, signedIn, REFLOW_VIEWPORT, async (page) => {
      const finding = reflowFinding(await reflow(page));
      return tag("reflow", finding ? [finding] : []);
    }),
  );
  return failed;
};

/** `--locale en-XA` visits every route in that locale: longer text, the same checks. */
const localeArg = process.argv.indexOf("--locale");
const PREFIX = localeArg > 0 ? `/${process.argv[localeArg + 1]}` : "";

const main = async () => {
  const app = await startApp({ build: process.argv.includes("--build") });
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const route of benchRoutes())
      failed += await checkRoute(browser, app.url, `${PREFIX}${route}`, true);
    for (const route of PUBLIC_ROUTES)
      failed += await checkRoute(browser, app.url, `${PREFIX}${route}`, false);
  } finally {
    await browser.close();
    await app.stop();
  }
  say(failed ? `\n${failed} failing checks` : "\nno accessibility findings");
  process.exit(failed ? 1 : 0);
};

await main();
