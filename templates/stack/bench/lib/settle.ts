/**
 * @file settle.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Click-to-content: when the new page's content stopped changing, from timestamped changes inside main.
 * @whererun [SERVER]
 */

/** One change inside `main`: when, and the path the page was on. */
export type ContentChange = { t: number; path: string };

/**
 * Milliseconds from the click until `main` last changed on the target route, once it has been
 * quiet for `quietMs`. Changes before the URL reached the route do not count.
 * @param start Click time.
 * @param changes Changes in order.
 * @param route Target path.
 * @param now Current time.
 * @param quietMs Quiet window.
 * @returns The time, or null while the route has not arrived or is still changing.
 */
export const contentSettled = (
  start: number,
  changes: ContentChange[],
  route: string,
  now: number,
  quietMs: number,
): number | null => {
  const arrived = changes.filter((change) => change.path === route && change.t >= start);
  const last = arrived.at(-1);
  if (!last || now - last.t < quietMs) return null;
  return last.t - start;
};
