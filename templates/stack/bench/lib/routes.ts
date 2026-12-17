/**
 * @file routes.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The routes every bench visits: the app's pages from NAV, so a new page is benched as soon as it is in the menu.
 * @whererun [SERVER]
 */

import { NAV } from "@/constants/nav";

/** NAV hrefs, once each, sorted. */
export const benchRoutes = (): string[] => [...new Set(NAV.map((item) => item.href))].sort();
