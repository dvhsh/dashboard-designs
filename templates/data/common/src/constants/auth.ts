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

/**
 * Sign-in refuses an account until its email is confirmed, and new accounts get a link. The first
 * account (the admin) counts as confirmed. Needs a working mailer.
 */
export const REQUIRE_EMAIL_VERIFICATION: boolean = false;

/** How long an invite link works. */
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Random bytes in an invite token (base64url, 43 characters). */
export const INVITE_TOKEN_BYTES = 32;

/** Shortest password the register, invite and change-password forms accept. */
export const PASSWORD_MIN = 8;

/** What forgot-password always says, so it never tells which emails have an account. */
export const RESET_SENT = "If that email has an account, we sent a link to reset the password.";

/**
 * Who must use TOTP. `false`: nobody can. `"optional"`: anyone may turn it on in Security.
 * `"admins"`: admins must set it up before using the dashboard. `"required"`: everyone must.
 */
export type TotpPolicy = false | "optional" | "admins" | "required";

/** Which ways in an app offers. Keep one way in on (`sign-in-methods`). */
export type SignInMethods = {
  /** Email and password, with reset by email. */
  password: boolean;
  /** Passkeys. With password off, sign-up enrols a passkey and recovery is an emailed link. */
  passkey: boolean;
  /** Sign in by an emailed link. Never makes an account. Needs mail in production. */
  magicLink: boolean;
  /** TOTP and backup codes, a second factor after a password or magic link. Needs password on. */
  totp: TotpPolicy;
};

/**
 * The sign-in methods this app uses. Changes the pages, the auth plugins and what Security shows;
 * see the dashboard-auth-methods skill before switching password off.
 */
export const SIGN_IN: SignInMethods = {
  password: true,
  passkey: false,
  magicLink: false,
  totp: false,
};

/** How long a sign-up passkey enrolment stays open. */
export const ENROL_TTL_MS = 15 * 60 * 1000;

/** How long an emailed add-a-passkey link works. */
export const RECOVER_TTL_MS = 60 * 60 * 1000;

/** Random bytes in an enrol token (base64url, 43 characters). */
export const ENROL_TOKEN_BYTES = 32;

/** Why the last way into an account cannot be removed. */
export const LAST_METHOD = "Add another passkey before removing this one.";

/** What lost-passkey always says, so it never tells which emails have an account. */
export const RECOVER_SENT = "If that email has an account, we sent a link to add a passkey.";

/** How long an emailed sign-in link works. */
export const MAGIC_LINK_TTL_MS = 10 * 60 * 1000;

/** What the sign-in link form always says, so it never tells which emails have an account. */
export const MAGIC_LINK_SENT = "If that email has an account, we sent a sign-in link.";

/** Why an account under a required TOTP policy cannot go further yet. */
export const TOTP_REQUIRED = "Set up two-factor authentication to continue.";

/** How long "Trust this device" skips the TOTP challenge. */
export const TRUST_DEVICE_DAYS = 30;

/** Backup codes made at setup and on each regenerate. */
export const BACKUP_CODES = 10;

/**
 * Whether a policy forces an account with this role to set up TOTP.
 * @param policy SIGN_IN.totp.
 * @param role The account's role.
 */
export const totpRequired = (policy: TotpPolicy, role: string): boolean =>
  policy === "required" || (policy === "admins" && role === "admin");
