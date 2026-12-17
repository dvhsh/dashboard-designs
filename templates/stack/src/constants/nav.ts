/**
 * @file nav.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's pages, as the command palette and the app shell list them. Every href must match a page route (architecture tests).
 * @whererun [SHARED]
 */

/** One page the palette can open. `keywords` match searches that the label does not contain. */
export type NavItem = { href: string; label: string; keywords?: string[] };

export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview" },
  { href: "/records", label: "Records", keywords: ["table", "list"] },
];
