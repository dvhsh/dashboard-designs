/**
 * @file messages.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Loads a locale's messages from messages/<locale>/<namespace>.json by static import, so Workers bundles them with no file reads. A key or file a translation lacks falls back to English. en-XA is generated from English.
 * @whererun [SERVER]
 */

import { TARGET_NAV } from "@/constants/target-nav";
import { ENGLISH } from "./english";
import { pseudoTree } from "./pseudo";
import { PSEUDO } from "./routing";

/** A namespace name: one file per area of the app, so each translator gets small files. */
export type Namespace = keyof typeof ENGLISH;

/** Every namespace, in the order ENGLISH lists them. */
export const NAMESPACES = Object.keys(ENGLISH) as Namespace[];

/**
 * Namespaces sent to the browser on every page: the app shell's and those of the shared components
 * (src/components/shared), which any page may render, and those the deploy target names its menu
 * entries from.
 */
export const SHELL: Namespace[] = [
  "common",
  "nav",
  "shell",
  "feedback",
  "charts",
  "help",
  "errors",
  "inputs",
  ...new Set(TARGET_NAV.map((item) => item.label.split(".")[0] as Namespace)),
];

/** Nested message tree. */
export type Tree = { [key: string]: string | Tree };

/** Reads one namespace file of one locale; an empty tree when there is none. */
export type Reader = (locale: string, ns: Namespace) => Promise<Tree>;

/**
 * Lay `over` on top of `base`, key by key.
 * @param base - the English tree
 * @param over - the translated tree, possibly partial
 * @returns the merged tree
 */
const merge = (base: Tree, over: Tree): Tree => {
  const out: Tree = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = typeof v === "object" && typeof b === "object" ? merge(b, v) : v;
  }
  return out;
};

/**
 * Read a namespace file: English from ENGLISH, others by import. The template literal keeps
 * the import visible to the bundler.
 * @param locale - the locale folder
 * @param ns - the namespace
 * @returns the tree, or an empty one when the file does not exist
 */
const importFile: Reader = async (locale, ns) => {
  if (locale === "en") return ENGLISH[ns] as Tree;
  try {
    return (await import(`../../messages/${locale}/${ns}.json`)).default as Tree;
  } catch {
    return {};
  }
};

/**
 * Every namespace for a locale, English underneath.
 * @param locale - the locale to load
 * @param read - the file reader; tests pass their own
 * @returns messages keyed by namespace
 */
export const loadMessages = async (
  locale: string,
  read: Reader = importFile,
): Promise<Record<Namespace, Tree>> => {
  const out = {} as Record<Namespace, Tree>;
  for (const ns of NAMESPACES) {
    const en = await read("en", ns);
    out[ns] =
      locale === PSEUDO ? pseudoTree(en) : locale === "en" ? en : merge(en, await read(locale, ns));
  }
  return out;
};
