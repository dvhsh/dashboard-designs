/**
 * @file optimistic.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Optimistic list updates: change the cached list before the server answers, and
 *   put back just what failed if the server says no. Use from useMutation's onMutate and onError.
 * @whererun [SHARED]
 */

import type { QueryClient, QueryKey } from "@tanstack/react-query";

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
