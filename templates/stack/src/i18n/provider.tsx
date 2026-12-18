/**
 * @file provider.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Hands client components their messages: only the namespaces asked for, plus common, so a page ships no more text than it shows.
 * @whererun [SERVER]
 */

import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import type { Namespace } from "./messages";

/**
 * Wrap client components that call useTranslations for these namespaces.
 * @param props.ns The namespaces the wrapped client components use.
 * @param props.children The client tree.
 */
export const Messages = async ({ ns, children }: { ns: Namespace[]; children: ReactNode }) => {
  const all = await getMessages();
  const picked = Object.fromEntries(
    [...new Set<Namespace>(["common", ...ns])].map((n) => [n, all[n]]),
  );
  return <NextIntlClientProvider messages={picked}>{children}</NextIntlClientProvider>;
};
