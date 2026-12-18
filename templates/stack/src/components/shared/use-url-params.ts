/**
 * @file use-url-params.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads and writes the current route's query string, keeping unrelated keys. The one place list state is written to the URL.
 * @whererun [CLIENT]
 */

"use client";

import { type ReadonlyURLSearchParams, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { pageHref } from "@/lib/data-views/page-href";

/** How a write navigates. */
export type UrlParamsOptions = {
  /** Extra keys to delete on this write, e.g. PAGE_PARAMS. */
  reset?: readonly string[];
  /** `push` (default) adds a history entry; `replace` does not (use it while typing). */
  mode?: "push" | "replace";
  /** Passed to the router as `{ scroll }`; left out when undefined. */
  scroll?: boolean;
};

/** Query-string helpers bound to the current pathname and search params. */
export type UrlParams = {
  params: ReadonlyURLSearchParams;
  /** Sets one key; `null` or `""` deletes it. */
  set: (key: string, value: string | null, opts?: UrlParamsOptions) => void;
  /** Sets several keys at once; `null` or `""` deletes a key. */
  setMany: (entries: Record<string, string | null>, opts?: UrlParamsOptions) => void;
};

/** The current search params plus stable setters that navigate to the updated URL. */
export const useUrlParams = (): UrlParams => {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const setMany = useCallback(
    (entries: Record<string, string | null>, opts: UrlParamsOptions = {}) => {
      const reset = Object.fromEntries((opts.reset ?? []).map((k) => [k, null]));
      const href = pageHref(pathname, params, { ...reset, ...entries });
      const nav = opts.scroll === undefined ? [] : [{ scroll: opts.scroll }];
      if (opts.mode === "replace") router.replace(href, ...nav);
      else router.push(href, ...nav);
    },
    [router, pathname, params],
  );

  const set = useCallback(
    (key: string, value: string | null, opts?: UrlParamsOptions) => setMany({ [key]: value }, opts),
    [setMany],
  );

  return { params, set, setMany };
};
