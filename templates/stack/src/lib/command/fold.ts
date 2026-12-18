/**
 * @file fold.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Matching that ignores accents and case: "resume" finds "Résumé". No cmdk import here, so the comboboxes that use foldContains do not pull cmdk into their pages.
 * @whererun [SHARED]
 */

/** Combining marks left after NFD splits a letter from its accent. */
const MARKS = /\p{M}/gu;

/**
 * The string with accents removed and lowercased, `ß` as `ss`, for matching only.
 * @param s Any text.
 */
export const foldSearch = (s: string): string =>
  s.normalize("NFD").replace(MARKS, "").toLowerCase().replace(/ß/g, "ss");

/**
 * True when `text` contains `query` once both are folded. React Aria's `filter` for comboboxes.
 * @param text The option's text.
 * @param query What was typed.
 */
export const foldContains = (text: string, query: string): boolean =>
  foldSearch(text).includes(foldSearch(query));
