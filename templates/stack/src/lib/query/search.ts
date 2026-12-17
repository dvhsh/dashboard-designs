/**
 * @file search.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Browser call to GET /api/search. Takes the query's AbortSignal, so TanStack
 *   cancels the request when a newer search replaces it.
 * @whererun [CLIENT]
 */

import type { SearchItem } from "@/lib/sample/search-data";

/**
 * Items matching `q`.
 * @param q Search text.
 * @param signal The query function's signal; aborting it cancels the request.
 */
export const fetchSearch = async (q: string, signal: AbortSignal): Promise<SearchItem[]> => {
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error(`search failed: ${res.status}`);
  return ((await res.json()) as { items: SearchItem[] }).items;
};
