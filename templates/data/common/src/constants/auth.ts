/**
 * @file auth.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Who may make an account, and how long an invite lasts.
 * @whererun [SERVER]
 */

/**
 * Anyone may register when true. False (the default): only the first account (it becomes admin)
 * and people holding an invite.
 */
export const OPEN_SIGNUP: boolean = false;

/** How long an invite link works. */
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Random bytes in an invite token (base64url, 43 characters). */
export const INVITE_TOKEN_BYTES = 32;

/** Shortest password the register, invite and change-password forms accept. */
export const PASSWORD_MIN = 8;
