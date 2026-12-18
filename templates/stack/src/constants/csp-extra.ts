/**
 * @file csp-extra.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sources a tier adds to the CSP. Empty in the stack tier; the data tier's copy of
 *   this file adds the captcha provider's. Relative imports only: next.config loads it.
 * @whererun [SERVER]
 */

/** Extra CSP sources, by directive. */
export type CspExtra = { script: string[]; frame: string[]; connect: string[] };

export const CSP_EXTRA: CspExtra = { script: [], frame: [], connect: [] };
