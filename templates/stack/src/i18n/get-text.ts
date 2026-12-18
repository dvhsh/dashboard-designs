/**
 * @file get-text.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server twin of useText: translates text that may be a message key.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { type TextOf, textOf } from "./use-text";

/** On the server: `const text = await getText(); text(error.message)`. */
export const getText = async (): Promise<TextOf> =>
  textOf((await getTranslations()) as unknown as Parameters<typeof textOf>[0]);
