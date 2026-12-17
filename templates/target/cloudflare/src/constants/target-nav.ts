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
  { href: "/admin/metrics", label: "Metrics", keywords: ["requests", "errors", "latency"] },
];
