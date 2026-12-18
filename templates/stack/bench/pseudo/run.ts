/**
 * @file run.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description bench:pseudo: visits every bench route in en-XA after it settles and fails on plain English, which is text that skipped the message files. The bench build serves en-XA (I18N_PSEUDO).
 * @whererun [SERVER]
 */

import { chromium } from "playwright";
import { prepareContext, startApp } from "../lib/app";
import { leftoverEnglish, SKIP_SELECTORS } from "../lib/pseudo";
import { benchRoutes, PUBLIC_ROUTES } from "../lib/routes";
import { say } from "../lib/say";

/** The test language the bench visits. */
const LOCALE = "en-XA";

/** The motion gallery is dev-only and marked i18n-ignore-file: its demo copy stays English. */
const SKIP_ROUTES = new Set(["/motion"]);

const main = async () => {
  const app = await startApp({ build: process.argv.includes("--build") });
  const browser = await chromium.launch();
  let failed = 0;
  try {
    const routes = [
      ...benchRoutes()
        .filter((route) => !SKIP_ROUTES.has(route))
        .map((route) => ({ route, signedIn: true })),
      ...PUBLIC_ROUTES.map((route) => ({ route, signedIn: false })),
    ];
    for (const { route, signedIn } of routes) {
      const context = await browser.newContext();
      if (signedIn) await prepareContext(context, app.url);
      const page = await context.newPage();
      const path = `/${LOCALE}${route === "/" ? "" : route}`;
      await page.goto(`${app.url}${path}`, { waitUntil: "networkidle" });
      const text = await page.evaluate((skip) => {
        const body = document.body.cloneNode(true) as HTMLElement;
        for (const node of body.querySelectorAll(skip.join(","))) node.remove();
        return body.innerText;
      }, SKIP_SELECTORS);
      await context.close();
      const words = leftoverEnglish(text);
      if (words.length) failed++;
      say(
        `${words.length ? "FAIL" : "ok  "} ${path}${words.length ? `: ${words.join(", ")}` : ""}`,
      );
    }
  } finally {
    await browser.close();
    await app.stop();
  }
  say(failed ? `\n${failed} pages with plain English` : "\nno plain English in en-XA");
  process.exit(failed ? 1 : 0);
};

await main();
