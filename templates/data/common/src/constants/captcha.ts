/**
 * @file captcha.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Each captcha provider's origin and the CSP sources it needs. A new provider adds a
 *   line here as well as its file in src/lib/captcha/.
 * @whererun [SHARED]
 */

/** Extra CSP sources, by directive. */
export type CaptchaCsp = { script: string[]; frame: string[]; connect: string[] };

export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

/** CSP sources by CAPTCHA_PROVIDER value. */
export const CAPTCHA_CSP: Record<string, CaptchaCsp> = {
  turnstile: { script: [TURNSTILE_ORIGIN], frame: [TURNSTILE_ORIGIN], connect: [TURNSTILE_ORIGIN] },
};

/** The forms a captcha guards. Each sends its own action, and the server accepts a token only for it. */
export const CAPTCHA_ACTIONS = [
  "sign-in",
  "register",
  "forgot-password",
  "magic-link",
  "lost-passkey",
] as const;
export type CaptchaAction = (typeof CAPTCHA_ACTIONS)[number];

/** How long the server waits for the service's answer before failing the check. */
export const CAPTCHA_VERIFY_TIMEOUT_MS = 5000;

/**
 * Cloudflare's documented test secrets (always pass, always fail, already spent). Their answers
 * carry hostname `example.com` and no action, so the hostname and action checks skip them.
 */
export const TURNSTILE_TEST_SECRETS: readonly string[] = [
  "1x0000000000000000000000000000000AA",
  "2x0000000000000000000000000000000AA",
  "3x0000000000000000000000000000000AA",
];
