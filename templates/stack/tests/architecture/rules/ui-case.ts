/**
 * @file ui-case.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Copy and alignment checks: English messages in sentence case, and long text left-aligned (no justified text, no centred prose).
 * @whererun [SERVER]
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { classValues } from "./a11y";
import { code, violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** Product and proper names that are Title Case by right ("Acme Cloud"). Add yours here. */
export const UI_CASE_ALLOW = new Set<string>([
  // Legal document names are proper names (legal mode).
  "Privacy Policy",
  "Refund Policy",
]);

/** A word that counts toward Title Case: a capital, then at least one lowercase letter. */
const CAPITALISED = /^[A-Z][a-z]/;
/** Acronyms, placeholders and numbers are neither case, so they don't count. */
const NEUTRAL = /^(?:[A-Z0-9]{2,}s?|\{[^}]*\}|[\d.,:%]+|[^A-Za-z]+)$/;

/** True for two or more counted words, every one capitalised. Allowed names are taken out first. */
const isTitleCase = (text: string, allow: Set<string>): boolean => {
  let rest = text;
  for (const name of allow) rest = rest.split(name).join(" ");
  const words = rest
    .replace(/[.,:;!?…"()]/g, " ")
    .split(/\s+/)
    .filter((w) => w !== "" && !NEUTRAL.test(w));
  return words.length >= 2 && words.every((w) => CAPITALISED.test(w));
};

/** Every string in a messages tree, with its dotted key. */
const entries = (value: unknown, prefix = ""): [string, string][] =>
  typeof value === "string"
    ? [[prefix, value]]
    : value && typeof value === "object"
      ? Object.entries(value).flatMap(([k, v]) => entries(v, prefix ? `${prefix}.${k}` : k))
      : [];

/**
 * English messages are in sentence case: a message of two or more words with every word
 * capitalised fails. Acronyms, `{placeholders}` and numbers don't count; `allow` holds proper
 * names, which are taken out of a message before it is judged.
 * @param root Project root.
 * @param allow Messages allowed in Title Case.
 */
export const checkUiCase = (root: string, allow: Set<string> = UI_CASE_ALLOW): Violation[] => {
  if (!existsSync(path.join(root, "messages/en"))) return [];
  return sourceFiles(root, "messages/en", /\.json$/).flatMap((file) =>
    entries(JSON.parse(read(root, file)))
      .filter(([, text]) => isTitleCase(text, allow))
      .map(([key, text]) =>
        violation("ui-case", file, `"${key}" is Title Case: use sentence case ("${text}")`),
      ),
  );
};

/** Justified text leaves rivers of space and reads unevenly. */
const JUSTIFY = /(?:^|[\s"'`:])text-justify\b/;
/** A reading measure: the class list holds long text. */
const PROSE = /(?:^|[\s"'`])(?:max-w-prose|prose)(?=[\s"'`]|$)/;
const CENTER = /(?:^|[\s"'`])text-center(?=[\s"'`]|$)/;

/**
 * Long text is left-aligned: `text-justify` anywhere fails, and so does `text-center` on a
 * block with a reading measure (`prose`, `max-w-prose`). A one-line empty message may centre.
 * @param root Project root.
 */
export const checkTextAlign = (root: string): Violation[] =>
  code(root)
    .filter((file) => {
      const source = stripComments(read(root, file));
      return (
        JUSTIFY.test(source) ||
        classValues(source).some((value) => PROSE.test(value) && CENTER.test(value))
      );
    })
    .map((file) =>
      violation("text-align", file, "justified or centred paragraph: left-align long text"),
    );
