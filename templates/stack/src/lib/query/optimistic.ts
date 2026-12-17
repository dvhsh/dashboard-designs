/**
 * @file optimistic.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cache updates for writes: change the cached data in place instead of fetching it
 *   again. Optimistic list removal with a targeted rollback, and row removal across cached pages.
 * @whererun [SHARED]
 */

import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { OffsetPage } from "@/lib/data-views/paging";

/** Rows one optimistic removal took out, with where each was, for `restore`. */
export type Removal<T> = { removed: { row: T; index: number }[] };

/**
 * Removes matching rows from the cached list at once. Cancels in-flight fetches of `key` first,
 * so an older response cannot write the rows back.
 * @param client The query client.
 * @param key The list's query key.
 * @param match True for rows to remove.
 * @returns The rows removed and their positions, for `restore`.
 */
export const optimisticRemove = async <T>(
  client: QueryClient,
  key: QueryKey,
  match: (row: T) => boolean,
): Promise<Removal<T>> => {
  await client.cancelQueries({ queryKey: key });
  const rows = client.getQueryData<T[]>(key) ?? [];
  const removed = rows.flatMap((row, index) => (match(row) ? [{ row, index }] : []));
  client.setQueryData<T[]>(
    key,
    rows.filter((row) => !match(row)),
  );
  return { removed };
};

/**
 * Puts back only the rows one failed write removed, at their old positions. Rows other writes
 * removed in the meantime stay gone.
 * @param client The query client.
 * @param key The list's query key.
 * @param removal What `optimisticRemove` returned; nothing happens when it is undefined.
 */
export const restore = <T>(
  client: QueryClient,
  key: QueryKey,
  removal: Removal<T> | undefined,
): void => {
  if (!removal?.removed.length) return;
  client.setQueryData<T[]>(key, (rows = []) => {
    const next = [...rows];
    for (const { row, index } of removal.removed)
      if (!next.includes(row)) next.splice(Math.min(index, next.length), 0, row);
    return next;
  });
};

/**
 * Takes the rows a confirmed delete removed out of every cached page under `prefix`, in place,
 * and lowers each page's total. No request runs: the page on screen updates at once. Pages are
 * then marked stale without refetching, because rows from later pages should move up and only the
 * server knows which: the next time a page is shown, it loads again.
 * @param client The query client.
 * @param prefix The key prefix every page shares (`queryKeys.recordsAll()`).
 * @param match True for rows the write removed.
 */
export const removeFromPages = async <T>(
  client: QueryClient,
  prefix: QueryKey,
  match: (row: T) => boolean,
): Promise<void> => {
  await client.cancelQueries({ queryKey: prefix });
  client.setQueriesData<OffsetPage<T>>({ queryKey: prefix }, (page) => {
    if (!page) return page;
    const rows = page.rows.filter((row) => !match(row));
    const gone = page.rows.length - rows.length;
    return gone ? { ...page, rows, total: Math.max(0, page.total - gone) } : page;
  });
  await client.invalidateQueries({ queryKey: prefix, refetchType: "none" });
};
