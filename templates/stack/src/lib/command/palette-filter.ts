/**
 * @file palette-filter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The command palette's accent- and case-blind filter. Ranking stays cmdk's own. Kept apart from fold.ts so only the lazy palette chunk imports cmdk.
 * @whererun [CLIENT]
 */

import { defaultFilter } from "cmdk";
import { foldSearch } from "@/lib/command/fold";

/**
 * cmdk's `filter`: folds the item, the query and the keywords, then scores with `defaultFilter`.
 * @param value The item's value.
 * @param search What was typed.
 * @param keywords The item's extra words.
 * @returns 0 for no match, higher for a better one.
 */
export const paletteFilter = (value: string, search: string, keywords?: string[]): number =>
  defaultFilter(foldSearch(value), foldSearch(search), keywords?.map(foldSearch));
