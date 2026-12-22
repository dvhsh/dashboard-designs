/**
 * @file routes.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The routes every bench visits: the app's pages from NAV, so a new page is benched as soon as it is in the menu.
 * @whererun [SERVER]
 */

import { NAV } from "@/constants/nav";
import { TARGET_BENCH_SKIP } from "@/constants/target-nav";
import { HELP_PAGES } from "@/content/help/index";

/**
 * NAV pages the bench cannot load, with why. The bench runs on placeholder env with no database,
 * so a page that needs a real signed-in user would hang. Check these by hand (dashboard-pages).
 */
export const BENCH_SKIP: Record<string, string> = {
  "/settings": "needs a signed-in user and the database",
  "/projects": "needs a signed-in user and the database",
  ...TARGET_BENCH_SKIP,
};

/** Routes outside NAV the bench visits too: the motion gallery (MOTION_GALLERY is on) and every help page. */
export const BENCH_EXTRA = ["/motion", ...Object.keys(HELP_PAGES).map((slug) => `/help/${slug}`)];

/** NAV hrefs and BENCH_EXTRA, once each, sorted, minus BENCH_SKIP. */
export const benchRoutes = (): string[] =>
  [...new Set<string>([...NAV.map((item) => item.href), ...BENCH_EXTRA])]
    .filter((href) => !(href in BENCH_SKIP))
    .sort();

/**
 * Pages the bench visits with no session cookie. Sign-in and register are left out: they read the
 * database even signed out, which the bench does not have, so the manual pass covers them
 * (docs/a11y/manual.md, sr-sign-in).
 */
export const PUBLIC_ROUTES: string[] = ["/accessibility"];
