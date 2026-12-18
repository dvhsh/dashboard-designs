/**
 * @file csp-extra.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sources the data tier adds to the CSP: the captcha provider's, when both captcha
 *   keys are set at build. Replaces the stack's empty copy. Relative imports and process.env only:
 *   next.config loads it before the app's env exists.
 * @whererun [SERVER]
 */

import { CAPTCHA_CSP } from "./captcha";

/** Extra CSP sources, by directive. */
export type CspExtra = { script: string[]; frame: string[]; connect: string[] };

type Source = Record<string, string | undefined>;

/**
 * The captcha provider's CSP sources, or none when captcha is off.
 * @param source Env values.
 */
export const captchaCsp = (source: Source): CspExtra => {
  const sources = CAPTCHA_CSP[source.CAPTCHA_PROVIDER?.trim() || "turnstile"];
  if (!source.CAPTCHA_SITE_KEY?.trim() || !source.CAPTCHA_SECRET_KEY?.trim() || !sources)
    return { script: [], frame: [], connect: [] };
  return sources;
};

export const CSP_EXTRA: CspExtra = captchaCsp(process.env);
