/**
 * @file config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Whether captcha is on, what pages pass the widget, and the verifier forms call.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import type { CaptchaMode, CaptchaProvider } from "./provider";
import { CAPTCHA_PROVIDERS } from "./providers";

type Source = {
  CAPTCHA_PROVIDER: string;
  CAPTCHA_MODE: CaptchaMode;
  CAPTCHA_SITE_KEY?: string;
  CAPTCHA_SECRET_KEY?: string;
};

/** What a page passes to the widget. */
export type CaptchaConfig = { provider: string; siteKey: string; mode: CaptchaMode };

const providerOf = (name: string): CaptchaProvider => {
  const provider = CAPTCHA_PROVIDERS[name];
  if (!provider) throw new Error(`Unknown CAPTCHA_PROVIDER: ${name}`);
  return provider;
};

/**
 * The widget's config, or null when captcha is off (no keys).
 * @param source Env values; the app's env by default.
 */
export const captchaConfig = (source: Source = env): CaptchaConfig | null => {
  if (!source.CAPTCHA_SITE_KEY || !source.CAPTCHA_SECRET_KEY) return null;
  providerOf(source.CAPTCHA_PROVIDER);
  return {
    provider: source.CAPTCHA_PROVIDER,
    siteKey: source.CAPTCHA_SITE_KEY,
    mode: source.CAPTCHA_MODE,
  };
};

/** The client's IP as the edge saw it. */
const clientIp = (headers: Headers): string | undefined =>
  headers.get("cf-connecting-ip") ??
  headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
  undefined;

/**
 * Checks a form's `captcha` field with the service. Undefined when captcha is off.
 * @param source Env values; the app's env by default.
 * @param fetcher Network access; tests pass a fake.
 * @param built The site key `next build` saw (next.config inlines it). Undefined outside a build.
 * @throws When captcha is on but the build had other keys or none: its pages ask for no token
 *   (or the wrong one) and its CSP blocks the widget, so every form would fail without a word.
 */
export const captchaVerifier = (
  source: Source = env,
  fetcher: typeof fetch = fetch,
  built: string | undefined = process.env.CAPTCHA_BUILT_SITE_KEY,
): ((form: FormData, headers: Headers) => Promise<boolean>) | undefined => {
  const secret = source.CAPTCHA_SECRET_KEY;
  const config = captchaConfig(source);
  if (!config || !secret) return undefined;
  if (built !== undefined && built !== config.siteKey)
    throw new Error(
      "CAPTCHA_SITE_KEY differs from the one the app was built with: rebuild with the captcha keys set",
    );
  const provider = providerOf(source.CAPTCHA_PROVIDER);
  return async (form, headers) => {
    const token = form.get("captcha");
    if (typeof token !== "string" || !token) return false;
    return provider.verify(secret, token, clientIp(headers), fetcher);
  };
};
