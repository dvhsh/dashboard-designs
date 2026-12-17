/**
 * @file keys.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Query keys in one place, so reads, prefetches and optimistic writes hit the same
 *   cache entry.
 * @whererun [SHARED]
 */

import type { ListQuery } from "@/lib/data-views/paging";

/** Every query key the app uses. Search text is trimmed and lowercased first. */
export const queryKeys = {
  activity: () => ["activity"] as const,
  search: (q: string) => ["search", q.trim().toLowerCase()] as const,
  /** Prefix of every records page, for invalidating them all. */
  recordsAll: () => ["records"] as const,
  records: (q: ListQuery) =>
    [
      "records",
      q.q.toLowerCase(),
      q.sort,
      q.dir,
      q.size,
      q.page,
      q.cursor ?? "",
      q.before ?? "",
    ] as const,
  setupSteps: () => ["setup-steps"] as const,
  commandSearch: (q: string) => ["command-search", q.trim().toLowerCase()] as const,
};
