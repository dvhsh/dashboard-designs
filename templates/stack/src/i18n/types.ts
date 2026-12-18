/**
 * @file types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Message and locale types for next-intl, taken from the English files, so a key that does not exist fails tsc in server and client code alike.
 * @whererun [SHARED]
 */

import type { Messages } from "./english";
import type { routing } from "./routing";

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: Messages;
  }
}
