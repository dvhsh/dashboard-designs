/**
 * @file i18n.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description i18n rules (`dashboard-i18n`): visible JSX text and text props come from messages,
 *   every translation matches English's keys and ICU arguments, no English key goes unused, and
 *   routing goes through @/i18n/navigation. Mark a deliberate literal with `i18n-ignore` on its
 *   line or the line above; a dev-only file with `i18n-ignore-file: <reason>` in its header.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { type Part, parse, signature } from "../../../src/i18n/icu";
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** Two letters in a row: a word, not punctuation, a symbol or a one-letter shortcut. */
const WORD = /[A-Za-z]{2,}/;

/** HTML entities such as `&nbsp;`, which are not words. */
const ENTITY = /&(?:[a-zA-Z]+|#\d+);/g;

/** A prop a person reads or hears, set to a string literal. */
const TEXT_PROP =
  /(?<![\w-])(aria-label|title|alt|placeholder|label|heading)=(?:"([^"]*)"|'([^']*)'|\{\s*(["'`])((?:(?!\4)[^\\]|\\.)*)\4\s*\})/g;

/**
 * Pages that render with no locale above them: the root layout failed (global-error) or no route
 * matched at all (global-not-found). They stay English.
 */
const NO_LOCALE = ["src/app/global-error.tsx", "src/app/global-not-found.tsx"];

/** A header marking a whole dev-only file (the motion gallery) as exempt, with its reason. */
const IGNORE_FILE = /i18n-ignore-file:\s*\S/;

/** Files whose JSX the rule reads: app code, not the i18n layer itself. */
const jsxFiles = (root: string): string[] =>
  sourceFiles(root, "src", /\.tsx$/).filter(
    (f) =>
      !f.startsWith("src/i18n/") &&
      !NO_LOCALE.includes(f) &&
      !IGNORE_FILE.test(read(root, f).split("\n").slice(0, 12).join("\n")),
  );

/**
 * Whether line `n` (1-based) or the line above carries `i18n-ignore`.
 * @param lines The file's lines.
 * @param n The line number.
 */
const ignored = (lines: string[], n: number): boolean =>
  /i18n-ignore/.test(lines[n - 1] ?? "") || /i18n-ignore/.test(lines[n - 2] ?? "");

/**
 * Runs of JSX text with their line, found where blanking JSX text changes the source.
 * @param source File contents.
 */
const textRuns = (source: string): { line: number; text: string }[] => {
  const kept = stripComments(source);
  const blank = stripComments(source, true);
  const marked = [...kept].map((ch, i) => (ch !== blank[i] ? ch : ch === "\n" ? "\n" : " "));
  return marked
    .join("")
    .split("\n")
    .flatMap((line, i) =>
      line
        .split(/\s{2,}/)
        .map((text) => text.trim())
        .filter((text) => WORD.test(text.replace(ENTITY, "")))
        .map((text) => ({ line: i + 1, text })),
    );
};

/**
 * Visible JSX text and text props (`aria-label`, `title`, `alt`, `placeholder`, `label`) written
 * as literals instead of coming from messages. `heading` covers cmdk group headings.
 * @param root Project root.
 */
export const checkJsxText = (root: string): Violation[] =>
  jsxFiles(root).flatMap((file) => {
    const source = read(root, file);
    const lines = source.split("\n");
    const code = stripComments(source, true);
    const props = [...code.matchAll(TEXT_PROP)].flatMap((m) => {
      const value = (m[2] ?? m[3] ?? m[5] ?? "").replace(/\$\{[^}]*\}/g, "");
      const line = code.slice(0, m.index).split("\n").length;
      return WORD.test(value) && !ignored(lines, line)
        ? [{ line, message: `${file}:${line} ${m[1]}=${JSON.stringify(value)}` }]
        : [];
    });
    const texts = textRuns(source)
      .filter(({ line }) => !ignored(lines, line))
      .map(({ line, text }) => ({ line, message: `${file}:${line} ${JSON.stringify(text)}` }));
    return [...props, ...texts]
      .sort((a, b) => a.line - b.line)
      .map(({ message }) => ({
        rule: "i18n-jsx-text",
        path: file,
        message,
      }));
  });

/** Nested message tree as read from JSON. */
type Tree = { [key: string]: string | Tree };

/**
 * Every message in a tree by its dotted key.
 * @param tree The tree.
 * @param prefix Keys so far.
 */
const flatten = (tree: Tree, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string"
      ? [[`${prefix}${k}`, v] as [string, string]]
      : flatten(v, `${prefix}${k}.`),
  );

/**
 * Parse a message, or undefined when it does not parse.
 * @param text The message.
 */
const tryParse = (text: string): Part[] | undefined => {
  try {
    return parse(text);
  } catch {
    return undefined;
  }
};

/** Namespaces a file opens with useTranslations or getTranslations. */
const NAMESPACE =
  /\b(?:useTranslations|getTranslations)\(\s*(?:\{[^}]*?namespace:\s*)?["'`]([\w.-]+)["'`]/g;

/** String literals, and the static start of template literals that build a key. */
const LITERAL = /(["'])([\w.-]+)\1/g;
const KEY_PREFIX = /`([\w.-]*)\$\{/g;
/** A key carrying its values as a query: `account.errors.passwordShort?min=${min}`. */
const KEY_QUERY = /`([\w.-]+)\?/g;

/**
 * Keys code uses: a full key in a string, a key inside a namespace the same file opens (or names
 * with an `i18n-namespace: <ns>` header, for a translator passed in as a prop), or a template
 * literal whose static start is a key prefix (`kinds.${kind}`).
 * @param root Project root.
 * @returns Exact keys used, and key prefixes used.
 */
const usedKeys = (root: string): { exact: Set<string>; prefixes: string[] } => {
  const exact = new Set<string>();
  const prefixes: string[] = [];
  for (const file of sourceFiles(root, "src", /\.tsx?$/)) {
    const source = read(root, file);
    const spaces = [
      "",
      ...[...source.matchAll(NAMESPACE)].map((m) => `${m[1]}.`),
      // A component handed a translator as a prop names its namespace in its header.
      ...[...source.matchAll(/i18n-namespace:\s*([\w.-]+)/g)].map((m) => `${m[1]}.`),
    ];
    for (const m of source.matchAll(LITERAL)) for (const ns of spaces) exact.add(`${ns}${m[2]}`);
    for (const m of source.matchAll(KEY_QUERY)) exact.add(m[1] as string);
    for (const m of source.matchAll(KEY_PREFIX))
      for (const ns of spaces) prefixes.push(`${ns}${m[1]}`);
  }
  return { exact, prefixes: prefixes.filter((p) => p.includes(".") && p.endsWith(".")) };
};

/**
 * Message files check against English: English messages parse; a translation has only English
 * keys, each parsing with the same arguments, tags and select cases; every English key is used.
 * @param root Project root.
 */
export const checkMessageKeys = (root: string): Violation[] => {
  const dir = path.join(root, "messages");
  if (!fs.existsSync(dir)) return [];
  const load = (locale: string, file: string): Tree =>
    JSON.parse(fs.readFileSync(path.join(dir, locale, file), "utf8")) as Tree;
  const bad = (file: string, message: string): Violation => ({
    rule: "i18n-keys",
    path: file,
    message: `${file}: ${message}`,
  });
  const out: Violation[] = [];
  const english = new Map<string, Part[] | undefined>();
  const files = fs.readdirSync(path.join(dir, "en")).filter((f) => f.endsWith(".json"));
  for (const file of files) {
    const ns = file.replace(/\.json$/, "");
    for (const [key, text] of flatten(load("en", file))) {
      const parts = tryParse(text);
      english.set(`${ns}.${key}`, parts);
      if (!parts) out.push(bad(`messages/en/${file}`, `"${key}" does not parse`));
    }
  }
  const locales = fs.readdirSync(dir).filter((l) => l !== "en");
  for (const locale of locales) {
    for (const file of fs.readdirSync(path.join(dir, locale)).filter((f) => f.endsWith(".json"))) {
      const ns = file.replace(/\.json$/, "");
      const at = `messages/${locale}/${file}`;
      for (const [key, text] of flatten(load(locale, file))) {
        if (!english.has(`${ns}.${key}`)) {
          out.push(bad(at, `"${key}" is not an English key`));
          continue;
        }
        const parts = tryParse(text);
        const source = english.get(`${ns}.${key}`);
        if (!parts) out.push(bad(at, `"${key}" does not parse`));
        else if (source && signature(parts).join() !== signature(source).join())
          out.push(
            bad(
              at,
              `"${key}" has ${signature(parts).join(", ") || "no arguments"} where English has ${signature(source).join(", ") || "none"}`,
            ),
          );
      }
    }
  }
  const { exact, prefixes } = usedKeys(root);
  for (const full of english.keys()) {
    if (exact.has(full) || prefixes.some((p) => full.startsWith(p))) continue;
    const [ns, ...rest] = full.split(".");
    out.push(bad(`messages/en/${ns}.json`, `"${rest.join(".")}" is used nowhere`));
  }
  return out;
};

/** next/navigation exports that have a locale-aware twin in @/i18n/navigation. */
const ROUTING = ["redirect", "permanentRedirect", "useRouter", "usePathname"];

/**
 * Links and routing go through @/i18n/navigation, so a path gets the page's locale.
 * @param root Project root.
 */
export const checkI18nLinks = (root: string): Violation[] =>
  sourceFiles(root, "src", /\.tsx?$/)
    .filter((f) => !f.startsWith("src/i18n/"))
    .flatMap((file) => {
      const source = stripComments(read(root, file));
      const link = /\bfrom\s*["']next\/link["']/.test(source)
        ? [`${file} imports next/link: use Link from @/i18n/navigation`]
        : [];
      const routing = [
        ...source.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']next\/navigation["']/g),
      ].flatMap((m) =>
        (m[1] as string)
          .split(",")
          .map(
            (s) =>
              s
                .trim()
                .replace(/^type\s+/, "")
                .split(/\s+as\s+/)[0] as string,
          )
          .filter((name) => ROUTING.includes(name))
          .map((name) => `${file} imports ${name} from next/navigation: use @/i18n/navigation`),
      );
      return [...link, ...routing].map((message) => ({ rule: "i18n-links", path: file, message }));
    });
