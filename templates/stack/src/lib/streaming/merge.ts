/**
 * @file merge.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Merging streamed items into a list by `seq`, so a stream and its poll fallback can
 *   both deliver an item and it shows once.
 * @whererun [SHARED]
 */

/**
 * `prev` plus the items in `incoming` it does not hold, sorted by `seq` and trimmed to the newest
 * `max`. Returns `prev` itself when nothing is new, so a cache write does not re-render.
 * @param prev Items held now.
 * @param incoming Items just received, in any order.
 * @param opts `order` "asc" (logs) or "desc" (feeds, newest first); `max` items kept.
 */
export const mergeBySeq = <T extends { seq: number }>(
  prev: T[],
  incoming: T[],
  opts: { order: "asc" | "desc"; max: number },
): T[] => {
  const seen = new Set(prev.map((i) => i.seq));
  const fresh = incoming.filter((i) => !seen.has(i.seq) && seen.add(i.seq));
  if (fresh.length === 0) return prev;
  const asc = [...prev, ...fresh].sort((a, b) => a.seq - b.seq).slice(-opts.max);
  return opts.order === "asc" ? asc : asc.reverse();
};

/**
 * The highest `seq` held, the cursor a reconnect or poll asks past. 0 when there are none.
 * @param items Items held now.
 */
export const lastSeq = (items: { seq: number }[]): number =>
  items.reduce((top, i) => Math.max(top, i.seq), 0);
