/**
 * @file provider.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Hands client components their messages: the shell's namespaces plus the ones a page asks
 *   for, so a page ships no more text than it shows. A nested provider replaces its parent's
 *   messages, so every one carries the shell's too.
 * @whererun [SERVER]
 */

import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import type { Namespace } from "./messages";

/** Namespaces the app shell's client components use on every page; always sent. */
const SHELL: Namespace[] = ["common", "nav", "shell", "feedback", "charts", "help", "errors"];

/**
 * Wrap client components that call useTranslations for these namespaces.
 * @param props.ns The namespaces the wrapped client components use.
 * @param props.children The client tree.
 */
export const Messages = async ({ ns, children }: { ns: Namespace[]; children: ReactNode }) => {
  const all = await getMessages();
  const picked = Object.fromEntries(
    [...new Set<Namespace>([...SHELL, ...ns])].map((n) => [n, all[n]]),
  );
  return <NextIntlClientProvider messages={picked}>{children}</NextIntlClientProvider>;
};
