/**
 * @file limits.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Size limits for crash reports and vitals. No zod here: the browser senders import these, and importing schemas.ts would ship zod (about 30 KB gz) in every route's first load.
 * @whererun [SHARED]
 */

/** Longest crash message accepted. */
export const MAX_ERROR_MESSAGE = 2000;
/** Longest pathname accepted. */
export const MAX_PATHNAME = 1000;
/** Most vitals in one batch. */
export const MAX_VITALS = 20;
