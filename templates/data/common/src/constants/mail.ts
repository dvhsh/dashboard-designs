/**
 * @file mail.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description How long a send may take, and how long reset and verification links work.
 * @whererun [SERVER]
 */

/** A send that takes longer fails (and is recorded as `mail.fail`). */
export const MAIL_TIMEOUT_MS = 10_000;

/** How long a password reset link works, in seconds. */
export const RESET_TTL_SECONDS = 60 * 60;

/** How long an email verification link works, in seconds. */
export const VERIFY_TTL_SECONDS = 24 * 60 * 60;
