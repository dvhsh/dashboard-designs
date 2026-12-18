/**
 * @file page-href.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Builds a list URL from the current search params and a patch, keeping every other key.
 * @whererun [SHARED]
 */

import type { AppPath } from "@/i18n/navigation";

/**
 * The URL for `pathname` with `params` changed by `patch`.
 * @param patch Keys to set; `null` or `""` deletes the key.
 * @returns The bare pathname when no params remain.
 */
export const pageHref = (
  pathname: string,
  params: URLSearchParams | { toString: () => string },
  patch: Record<string, string | null>,
): AppPath => {
  const next = new URLSearchParams(params.toString());
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  // The current path with new params is a route by construction.
  return (qs ? `${pathname}?${qs}` : pathname) as AppPath;
};
