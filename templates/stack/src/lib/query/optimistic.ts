/**
 * @file optimistic.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Optimistic list updates: change the cached list before the server answers, and
 *   put the snapshot back if it fails. Use from useMutation's onMutate and onError.
 * @whererun [SHARED]
 */

import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Removes matching rows from the cached list at once. Cancels in-flight fetches of `key` first,
 * so an older response cannot write the rows back.
 * @param client The query client.
 * @param key The list's query key.
 * @param match True for rows to remove.
 * @returns The list as it was, for `restore`.
 */
export const optimisticRemove = async <T>(
  client: QueryClient,
  key: QueryKey,
  match: (row: T) => boolean,
): Promise<{ previous: T[] | undefined }> => {
  await client.cancelQueries({ queryKey: key });
  const previous = client.getQueryData<T[]>(key);
  client.setQueryData<T[]>(key, (rows) => rows?.filter((row) => !match(row)));
  return { previous };
};

/**
 * Puts a snapshot from `optimisticRemove` back after a failed write.
 * @param client The query client.
 * @param key The list's query key.
 * @param previous The snapshot; nothing happens when it is undefined.
 */
export const restore = <T>(client: QueryClient, key: QueryKey, previous: T[] | undefined): void => {
  if (previous !== undefined) client.setQueryData(key, previous);
};
