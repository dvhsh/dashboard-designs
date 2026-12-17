/**
 * @file performance.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Performance constants: how long cached data stays fresh, how long search waits
 *   for typing to stop, how many results it returns, and the row height lists virtualize with.
 * @whererun [SHARED]
 */

/** Cached query data counts as fresh for 30 s; older data shows at once and refetches behind it. */
export const QUERY_STALE_MS = 30_000;

/** Search waits this long after the last keystroke before it asks the server. */
export const SEARCH_DEBOUNCE_MS = 250;

/** The most results one search returns. */
export const SEARCH_RESULT_LIMIT = 500;

/** Estimated row height in px for virtual lists (spacing-6). */
export const VIRTUAL_ROW_ESTIMATE = 44;

/** Rows rendered beyond the visible window, each way. */
export const VIRTUAL_OVERSCAN = 8;
