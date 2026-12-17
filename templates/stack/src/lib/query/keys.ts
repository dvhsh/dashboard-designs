/**
 * @file keys.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Query keys in one place, so reads, prefetches and optimistic writes hit the same
 *   cache entry.
 * @whererun [SHARED]
 */

/** Every query key the app uses. Search text is trimmed and lowercased first. */
export const queryKeys = {
  activity: () => ["activity"] as const,
  search: (q: string) => ["search", q.trim().toLowerCase()] as const,
  commandSearch: (q: string) => ["command-search", q.trim().toLowerCase()] as const,
};
