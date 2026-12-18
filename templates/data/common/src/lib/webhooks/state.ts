/**
 * @file state.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What a webhook settings action answers: done (with a secret to show once), or a message key.
 * @whererun [SHARED]
 */

/** The answer. */
export type WebhookState = { ok?: boolean; error?: string; secret?: string };
