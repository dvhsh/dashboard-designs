/**
 * @file commands.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Command palette limits: results per record type and how many recent pages it remembers.
 * @whererun [SHARED]
 */

/** Search results shown per record type; the palette is for jumping, not browsing. */
export const PALETTE_RESULTS_PER_KIND = 5;

/** Recent pages kept in local storage. */
export const RECENTS_LIMIT = 8;
