/**
 * @file pseudo.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Finds plain English on an en-XA page. Every en-XA message is accented and wrapped in brackets, so a plain word outside brackets is text that skipped the message files.
 * @whererun [SERVER]
 */

/** Selectors whose text is not interface text: data, code, shortcuts, and English-only help. */
export const SKIP_SELECTORS = [
  "[translate=no]",
  "code",
  "pre",
  "kbd",
  "script",
  "style",
  "[lang=en]",
  // React Aria date segments: their placeholders (yyyy) come from its own translations (ruling).
  "[role=spinbutton]",
];

/**
 * Words of three or more plain letters outside `[…]` (nested too), URLs removed; each once.
 * @param text The page's visible text.
 * @returns The leftover words, in order of first appearance.
 */
export const leftoverEnglish = (text: string): string[] => {
  // Innermost brackets first: a message may hold another (a series label inside a summary).
  let outside = text.replace(/https?:\/\/\S+/g, " ");
  while (/\[[^[\]]*\]/.test(outside)) outside = outside.replace(/\[[^[\]]*\]/g, " ");
  return [...new Set(outside.match(/[A-Za-z]{3,}/g) ?? [])];
};
