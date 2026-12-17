/**
 * @file search-data.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample rows for the overview search. A data tier replaces searchSample with a
 *   database query that takes the same AbortSignal.
 * @whererun [SERVER]
 */

import { SEARCH_RESULT_LIMIT } from "@/constants/performance";

export type SearchItem = { id: string; title: string };

const KINDS = ["Invoice", "Deploy", "Report", "Ticket", "Alert"];

/** 2,000 generated rows, enough to need a virtual list. */
const ROWS: SearchItem[] = Array.from({ length: 2000 }, (_, i) => ({
  id: `item-${i}`,
  title: `${KINDS[i % KINDS.length]} item ${i}`,
}));

/**
 * Rows whose title contains `q` (case ignored), at most SEARCH_RESULT_LIMIT.
 * @param q Search text, already trimmed.
 * @param signal Stops the search: throws `signal.reason` once aborted.
 */
export const searchSample = (q: string, signal: AbortSignal): SearchItem[] => {
  signal.throwIfAborted();
  const needle = q.toLowerCase();
  const out: SearchItem[] = [];
  for (const row of ROWS) {
    if (row.title.toLowerCase().includes(needle)) out.push(row);
    if (out.length === SEARCH_RESULT_LIMIT) break;
  }
  return out;
};
