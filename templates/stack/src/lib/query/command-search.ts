/**
 * @file command-search.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The command palette's search request. The query function's signal cancels it when the text changes.
 * @whererun [CLIENT]
 */

import type { ResultGroup } from "@/lib/command/providers";

/**
 * Result groups matching `q`.
 * @param q Search text.
 * @param signal The query function's signal; aborting it cancels the request.
 */
export const fetchCommandSearch = async (
  q: string,
  signal: AbortSignal,
): Promise<ResultGroup[]> => {
  const res = await fetch(`/api/command-search?q=${encodeURIComponent(q)}`, { signal });
  if (!res.ok) throw new Error(`command search failed: ${res.status}`);
  return ((await res.json()) as { groups: ResultGroup[] }).groups;
};
