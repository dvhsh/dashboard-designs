/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mobile layout audit: every route at phone, tablet and desktop. Fails on sideways scroll, content past the screen edge, tap targets under 44 px on touch screens, a broken phone menu, a sidebar or drawer footer that is not at the bottom, timeouts and error pages. Screenshots go to bench/mobile/shots/. Usage: bun run bench:mobile [--build].
 * @whererun [SERVER]
 */

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { type Browser, chromium, type Page } from "playwright";
import { BENCH_SIZES, type BenchSize } from "@/constants/mobile";
import { prepareContext, startApp } from "../lib/app";
import { benchRoutes } from "../lib/routes";
import { say } from "../lib/say";
import { type TapCandidate, tapFinding } from "../lib/tap";

const GOTO_TIMEOUT_MS = 20_000;
const SHOTS = join(process.cwd(), "bench", "mobile", "shots");
const MAX_LISTED = 8;

const shotName = (route: string) =>
  route === "/" ? "index" : route.slice(1).replaceAll("/", "__");

type Measured = { overflow: string[]; taps: (TapCandidate & { label: string })[] };

/** Overflow findings and every visible control's size, measured in the page. */
const measureLayout = (page: Page): Promise<Measured> =>
  page.evaluate(() => {
    const overflow: string[] = [];
    const taps: Measured["taps"] = [];
    const doc = document.documentElement;
    const vw = doc.clientWidth;
    if (doc.scrollWidth > vw) overflow.push(`page scrolls sideways: ${doc.scrollWidth} > ${vw}`);
    const describe = (el: Element) => {
      const text = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
      const label = el.getAttribute("aria-label");
      return `${el.tagName.toLowerCase()}${label ? `[${label}]` : ""}${text ? ` "${text}"` : ""}`;
    };
    const clipped = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (/auto|scroll|hidden|clip/.test(cs.overflowX)) return true;
        if (cs.display === "none" || cs.visibility === "hidden") return true;
      }
      return false;
    };
    const kind = (el: Element): TapCandidate["kind"] | null => {
      if (el.matches('input[type="checkbox"], input[type="radio"]')) return "checkbox";
      if (el.matches('input[type="hidden"]')) return null;
      if (el.matches("input, select, textarea")) return "field";
      if (el.matches("a[href]")) return "link";
      if (el.matches('button, [role="button"], summary')) return "button";
      return null;
    };
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) continue; // sr-only and empty
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (el.closest("dialog:not([open])")) continue;
      if (r.right > vw + 1 && !clipped(el))
        overflow.push(`${describe(el)} right=${Math.round(r.right)} > ${vw}`);
      const k = kind(el);
      if (k)
        taps.push({
          kind: k,
          inText: Boolean(el.closest("p")),
          width: r.width,
          height: r.height,
          label: describe(el),
        });
    }
    return { overflow, taps };
  });

/** Findings for one page: overflow anywhere, and small tap targets on touch screens. */
const layoutFindings = async (page: Page, touch: boolean): Promise<string[]> => {
  const { overflow, taps } = await measureLayout(page);
  const small = touch
    ? taps.flatMap((tap) => {
        const finding = tapFinding(tap);
        return finding ? [`${tap.label} ${finding}`] : [];
      })
    : [];
  return [...new Set([...overflow, ...small])];
};

/** Room allowed between a footer and the bottom of the screen: the panel's padding. */
const FOOTER_GAP_PX = 32;

/**
 * A finding when a footer is not at the bottom of the screen.
 * @param page The page, already scrolled where it should be measured.
 * @param selector The footer.
 * @param name What to call it in the finding.
 */
const footerFindings = async (page: Page, selector: string, name: string): Promise<string[]> => {
  const box = await page.locator(selector).boundingBox();
  if (!box) return [`${name} footer not visible`];
  const gap = await page.evaluate((bottom) => window.innerHeight - bottom, box.y + box.height);
  return gap < -1 || gap > FOOTER_GAP_PX
    ? [`${name} footer is ${Math.round(gap)}px from the bottom of the screen`]
    : [];
};

/** On wide screens: the sidebar footer stays at the bottom, on a short page and down a long one. */
const sidebarFindings = async (page: Page): Promise<string[]> => {
  if (!(await page.locator("aside > footer").isVisible())) return []; // a page outside the shell
  const atTop = await footerFindings(page, "aside > footer", "sidebar");
  await page.evaluate(() => {
    const main = document.querySelector("main");
    if (main) main.style.minHeight = `${window.innerHeight * 3}px`;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  });
  const scrolled = await footerFindings(page, "aside > footer", "sidebar (scrolled)");
  return [...atTop, ...scrolled];
};

/** At phone size: Menu opens the drawer with its footer at the bottom, Escape closes it. */
const menuFindings = async (page: Page): Promise<string[]> => {
  const menu = page.getByRole("button", { name: "Menu" });
  if (!(await menu.isVisible())) return ["Menu button not visible"];
  await menu.click();
  const drawer = page.locator("dialog[open]");
  try {
    await drawer.waitFor({ state: "visible", timeout: 2000 });
  } catch {
    return ["Menu did not open the drawer"];
  }
  const footer = await footerFindings(page, "dialog[open] footer", "drawer");
  await page.keyboard.press("Escape");
  try {
    await drawer.waitFor({ state: "detached", timeout: 2000 });
  } catch {
    return [...footer, "Escape did not close the drawer"];
  }
  return footer;
};

const audit = async (browser: Browser, url: string, size: BenchSize, route: string) => {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.dpr,
    isMobile: size.touch,
    hasTouch: size.touch,
  });
  await prepareContext(context, url);
  const page = await context.newPage();
  try {
    try {
      const response = await page.goto(`${url}${route}`, {
        waitUntil: "networkidle",
        timeout: GOTO_TIMEOUT_MS,
      });
      if (!response?.ok()) return [`status ${response?.status()}`];
    } catch (error) {
      return [`timeout: ${(error as Error).message.split("\n")[0]}`];
    }
    // With no CSS every measurement below is noise: name the cause instead.
    if (await page.evaluate(() => document.styleSheets.length === 0))
      return ["the page loaded without its stylesheet"];
    const found = await layoutFindings(page, size.touch);
    const dir = join(SHOTS, size.name);
    mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: join(dir, `${shotName(route)}.png`), fullPage: true });
    if (size.name === "phone") found.push(...(await menuFindings(page)));
    else found.push(...(await sidebarFindings(page)));
    return found.length > MAX_LISTED
      ? [...found.slice(0, MAX_LISTED), `...and ${found.length - MAX_LISTED} more`]
      : found;
  } finally {
    await context.close();
  }
};

const main = async () => {
  const app = await startApp({ build: process.argv.includes("--build") });
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const route of benchRoutes()) {
      for (const size of BENCH_SIZES) {
        const findings = await audit(browser, app.url, size, route);
        if (findings.length) failed++;
        say(`${findings.length ? "FAIL" : "ok  "} ${size.name.padEnd(7)} ${route}`);
        for (const finding of findings) say(`       ${finding}`);
      }
    }
  } finally {
    await browser.close();
    await app.stop();
  }
  say(failed ? `\n${failed} failing route/size pairs` : "\nall routes pass");
  process.exit(failed ? 1 : 0);
};

await main();
