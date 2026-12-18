/**
 * @file redirect.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server-side redirect to a locale-free path in the current request's locale.
 * @whererun [SERVER]
 */

import { getLocale } from "next-intl/server";
import { redirect } from "./navigation";

/**
 * Redirect to a page in the locale this request is in.
 * @param href A locale-free path, with an optional query: `/sign-in?notice=reset`.
 * @returns Never: it throws Next's redirect.
 */
export const localeRedirect = async (href: string): Promise<never> =>
  redirect({ href, locale: await getLocale() });
