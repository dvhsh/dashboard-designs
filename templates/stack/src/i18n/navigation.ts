/**
 * @file navigation.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Locale-aware Link, redirect, usePathname, useRouter and getPathname. Hrefs are written without the locale; English stays unprefixed and other locales get theirs. Use these instead of next/link and next/navigation's routing (rule i18n-links).
 * @whererun [SHARED]
 */

import { createNavigation } from "next-intl/navigation";
import type { AppRoutes } from "../../.next/types/routes";
import { routing } from "./routing";

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);

/** `[param]` segments as any text: `/help/[slug]` becomes `/help/${string}`. */
type Fill<S extends string> = S extends `${infer A}[${string}]${infer B}`
  ? `${A}${string}${Fill<B>}`
  : S;

/** Page routes without the locale segment; the catch-all 404 is no destination. */
type Pages<R> = R extends "/[locale]"
  ? "/"
  : R extends "/[locale]/[...rest]"
    ? never
    : R extends `/[locale]${infer Rest}`
      ? Fill<Rest>
      : never;

/**
 * A page path as code writes it, without the locale: `/overview`, `/help/${string}`, with an
 * optional query or hash. Checked against the app's real pages, as typedRoutes did before pages
 * moved under `[locale]`.
 */
export type AppPath =
  Pages<AppRoutes> | `${Pages<AppRoutes>}?${string}` | `${Pages<AppRoutes>}#${string}`;
