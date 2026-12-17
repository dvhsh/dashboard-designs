/**
 * @file nav.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's pages (Cloudflare: adds /admin/metrics), as the command palette and the app shell list them. Every href must match a page route (architecture tests).
 * @whererun [SHARED]
 */

import type { Route } from "next";

/** One page the palette can open. `keywords` match searches that the label does not contain. */
export type NavItem = { href: Route; label: string; keywords?: string[] };

export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview" },
  { href: "/records", label: "Records", keywords: ["table", "list"] },
  { href: "/admin/metrics", label: "Metrics", keywords: ["requests", "errors", "latency"] },
];

/** Where a page outside NAV is linked from. `link` is the exact text `file` must hold (default `href="<route>"`); dynamic routes need it. */
export type ParentLink = { parent: string; file: string; link?: string };

/**
 * Pages outside NAV, keyed by route (`/records/[id]`), with the file that links to them. The
 * reachability check fails a page in neither table and an entry whose page, file or link is gone.
 * Write `link` in double quotes.
 */
export const PARENT_LINKED: Record<string, ParentLink> = {};
