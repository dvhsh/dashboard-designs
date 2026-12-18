/**
 * @file pseudo.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The en-XA test language, built from English outside production: letters get accents, each word grows by about a third, and each message sits in brackets. Plain English left on a page is text that skipped the message files; clipped text is a layout that breaks in a longer language.
 * @whererun [SERVER]
 */

import { type Part, parse } from "./icu";

/** Accented stand-ins for ASCII letters. */
const ACCENT: Record<string, string> = Object.fromEntries(
  [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((c, i) => [
    c,
    [..."áƀçđéƒĝĥíĵķĺɱñóþǫŕšŧúṽŵẋýžÁƁÇĐÉƑĜĤÍĴĶĹḾÑÓÞǪŔŠŦÚṼŴẊÝŽ"][i],
  ]),
);

/**
 * Accent a run of text and pad each word by about 35%.
 * @param s - plain text
 * @returns the pseudo text
 */
const stretch = (s: string): string =>
  // Each word grows by its own third, as real translations do, so no one run is unbreakable.
  s.replace(
    /[A-Za-z]+/g,
    (w) => [...w].map((c) => ACCENT[c] ?? c).join("") + "~".repeat(Math.ceil(w.length * 0.35)),
  );

/**
 * Write parts back to message text with every text run stretched. Quote characters ICU would
 * read as syntax.
 * @param parts - the parsed message
 * @returns the pseudo message
 */
const write = (parts: Part[]): string =>
  parts
    .map((p) => {
      if (p.type === "text") return stretch(p.value).replace(/'/g, "''").replace(/[{}<]/g, "'$&'");
      if (p.type === "pound") return "#";
      if (p.type === "arg") return `{${p.name}}`;
      if (p.type === "tag") return `<${p.name}>${write(p.children)}</${p.name}>`;
      const cases = Object.entries(p.cases)
        .map(([k, v]) => `${k} {${write(v)}}`)
        .join(" ");
      return `{${p.name}, ${p.type}, ${cases}}`;
    })
    .join("");

/**
 * Turn one English message into its pseudo form.
 * @param src - the English message
 * @returns the bracketed, accented, longer message
 */
export const pseudo = (src: string): string => `[${write(parse(src))}]`;

/**
 * Turn a whole message tree into pseudo text, leaving keys as they are.
 * @param tree - nested messages
 * @returns the same shape with every message converted
 */
export const pseudoTree = <T>(tree: T): T =>
  (typeof tree === "string"
    ? pseudo(tree)
    : Object.fromEntries(
        Object.entries(tree as Record<string, unknown>).map(([k, v]) => [k, pseudoTree(v)]),
      )) as T;
