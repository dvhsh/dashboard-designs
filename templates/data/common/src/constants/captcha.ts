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
