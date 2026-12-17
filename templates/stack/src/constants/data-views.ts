/**
 * @file data-views.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description List paging limits: page sizes and the URL keys that hold the page position.
 * @whererun [SHARED]
 */

/** Rows per page when the URL names none. */
export const PAGE_SIZE = 25;

/** The page sizes a list offers. 250 passes LAYOUT_ROW_LIMIT, so that page renders virtually. */
export const PAGE_SIZES = [25, 50, 100, 250] as const;

/** The largest page the server returns. */
export const MAX_PAGE_SIZE = 250;

/** URL keys for the page position; any filter or sort change deletes them. */
export const PAGE_PARAMS = ["page", "cursor", "before"] as const;
