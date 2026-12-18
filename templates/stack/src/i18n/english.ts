/**
 * @file english.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every English namespace, imported statically: the source of message types, the fallback under
 *   every translation, and the messages component tests render with. Add a namespace here and in
 *   messages/en/ together; the data tier and target add theirs in data-messages.ts and
 *   target-messages.ts.
 * @whererun [SHARED]
 */

import a11y from "../../messages/en/a11y.json";
import charts from "../../messages/en/charts.json";
import common from "../../messages/en/common.json";
import errors from "../../messages/en/errors.json";
import feedback from "../../messages/en/feedback.json";
import help from "../../messages/en/help.json";
import inputs from "../../messages/en/inputs.json";
import legal from "../../messages/en/legal.json";
import nav from "../../messages/en/nav.json";
import overview from "../../messages/en/overview.json";
import records from "../../messages/en/records.json";
import shell from "../../messages/en/shell.json";
import { DATA_MESSAGES } from "./data-messages";
import { TARGET_MESSAGES } from "./target-messages";

/** The English messages, by namespace: the stack's, then the data tier's and the target's. */
export const ENGLISH = {
  a11y,
  charts,
  common,
  errors,
  feedback,
  help,
  inputs,
  legal,
  nav,
  overview,
  records,
  shell,
  ...DATA_MESSAGES,
  ...TARGET_MESSAGES,
};

/** The English messages' shape. */
export type Messages = typeof ENGLISH;

/** Every message key path below `T`, dotted: `nav.overview`, `shell.palette.empty`. */
type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** A full message key. Registries (NAV, commands) store these; components translate them. */
export type MessageKey = Leaves<Messages>;
