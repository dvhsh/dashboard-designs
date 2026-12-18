/**
 * @file types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Message and locale types for next-intl, taken from the English files, so a key that does not exist fails tsc in server and client code alike.
 * @whererun [SHARED]
 */

import type common from "../../messages/en/common.json";
import type { routing } from "./routing";

/** The English messages, by namespace. */
export type Messages = { common: typeof common };

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: Messages;
  }
}
