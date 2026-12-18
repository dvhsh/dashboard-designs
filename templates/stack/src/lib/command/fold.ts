/**
 * @file fold.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Palette matching that ignores accents and case: "resume" finds "Résumé". Ranking stays cmdk's own.
 * @whererun [SHARED]
 */

import { defaultFilter } from "cmdk";

/** Combining marks left after NFD splits a letter from its accent. */
const MARKS = /\p{M}/gu;

/**
 * The string with accents removed and lowercased, `ß` as `ss`, for matching only.
 * @param s Any text.
 */
export const foldSearch = (s: string): string =>
  s.normalize("NFD").replace(MARKS, "").toLowerCase().replace(/ß/g, "ss");

/**
 * cmdk's `filter`: folds the item, the query and the keywords, then scores with `defaultFilter`.
 * @param value The item's value.
 * @param search What was typed.
 * @param keywords The item's extra words.
 * @returns 0 for no match, higher for a better one.
 */
export const paletteFilter = (value: string, search: string, keywords?: string[]): number =>
  defaultFilter(foldSearch(value), foldSearch(search), keywords?.map(foldSearch));

/**
 * True when `text` contains `query` once both are folded. React Aria's `filter` for comboboxes.
 * @param text The option's text.
 * @param query What was typed.
 */
export const foldContains = (text: string, query: string): boolean =>
  foldSearch(text).includes(foldSearch(query));
