/**
 * @file page-window.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The numbered pager's window: first and last page, the current page and its neighbours, gaps between.
 * @whererun [SHARED]
 */

/**
 * Page numbers to show, with "gap" where pages are skipped.
 * @param current The current page; clamped to 1..total.
 * @param total Total pages, at least 1.
 */
export const pageWindow = (current: number, total: number): (number | "gap")[] => {
  const last = Math.max(1, total);
  const at = Math.min(Math.max(1, current), last);
  const shown = new Set([1, last, at - 1, at, at + 1]);
  const out: (number | "gap")[] = [];
  let prev = 0;
  for (let p = 1; p <= last; p++) {
    if (!shown.has(p)) continue;
    if (p - prev > 1) out.push("gap");
    out.push(p);
    prev = p;
  }
  return out;
};
