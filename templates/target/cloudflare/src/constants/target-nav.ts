/**
 * @file target-nav.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Pages only this deploy target has, appended to NAV. Cloudflare: /admin/metrics.
 * @whererun [SHARED]
 */

import type { NavItem } from "@/constants/nav";

/** Nav entries for pages the target adds. */
export const TARGET_NAV: NavItem[] = [
  { href: "/admin/metrics", label: "admin.nav.metrics", keywords: "admin.nav.keywords" },
];

/** TARGET_NAV pages the bench cannot load, with why (bench/lib/routes.ts). */
export const TARGET_BENCH_SKIP: Record<string, string> = {
  "/admin/metrics": "needs a signed-in admin and Analytics Engine",
};
