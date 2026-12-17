/**
 * @file routes.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The routes every bench visits: the app's pages from NAV, so a new page is benched as soon as it is in the menu.
 * @whererun [SERVER]
 */

import { existsSync } from "node:fs";
import { NAV } from "@/constants/nav";

/**
 * NAV pages the bench cannot load, with why. The bench runs on placeholder env with no database,
 * so a page that needs a real signed-in user would hang. Check these by hand (dashboard-pages).
 */
export const BENCH_SKIP: Record<string, string> = {
  "/settings": "needs a signed-in user and the database",
};

/** Routes outside NAV the bench visits too: the motion gallery (MOTION_GALLERY is on). */
export const BENCH_EXTRA = ["/motion"];

/** NAV hrefs and BENCH_EXTRA, once each, sorted, minus BENCH_SKIP. */
export const benchRoutes = (): string[] =>
  [...new Set<string>([...NAV.map((item) => item.href), ...BENCH_EXTRA])]
    .filter((href) => !(href in BENCH_SKIP))
    .sort();

/** Signed-out pages in the data tier, checked only when the app has them. */
const AUTH_PAGES = ["/sign-in", "/register"];

/**
 * Pages the bench visits with no session cookie: the accessibility statement, plus sign-in and
 * register when the app has accounts.
 */
export const PUBLIC_ROUTES: string[] = [
  ...AUTH_PAGES.filter((route) => existsSync(`src/app/(auth)${route}/page.tsx`)),
  "/accessibility",
];
