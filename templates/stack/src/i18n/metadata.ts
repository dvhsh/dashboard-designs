/**
 * @file metadata.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Page metadata in the page's locale: a page whose title is one message writes `export const generateMetadata = titled("nav.help");`.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { MessageKey } from "./english";

/**
 * A generateMetadata that sets the title (and description) from messages.
 * @param title Message key of the title.
 * @param description Message key of the description, if the page has one.
 * @param extra Other metadata, unchanged.
 * @returns The function Next calls for the page's metadata.
 */
export const titled =
  (title: MessageKey, description?: MessageKey, extra: Metadata = {}) =>
  async (): Promise<Metadata> => {
    const t = await getTranslations();
    return { ...extra, title: t(title), ...(description ? { description: t(description) } : {}) };
  };
