/**
 * @file english.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every English namespace, imported statically: the source of message types, the fallback under every translation, and the messages component tests render with. Add a namespace here and in messages/en/ together.
 * @whererun [SHARED]
 */

import common from "../../messages/en/common.json";

/** The English messages, by namespace. */
export const ENGLISH = { common };

/** The English messages' shape. */
export type Messages = typeof ENGLISH;
