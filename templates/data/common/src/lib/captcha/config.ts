/**
 * @file config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Whether captcha is on, what pages pass the widget, and the verifier forms call.
 * @whererun [SERVER]
 */

import { type CaptchaAction, TURNSTILE_TEST_SECRETS } from "@/constants/captcha";
import { env } from "@/lib/env";
import { reportError } from "@/lib/observability/report-error";
import type { CaptchaMode, CaptchaOutcome, CaptchaProvider } from "./provider";
import { CAPTCHA_PROVIDERS } from "./providers";

type Source = {
  CAPTCHA_PROVIDER: string;
  CAPTCHA_MODE: CaptchaMode;
  CAPTCHA_SITE_KEY?: string;
  CAPTCHA_SECRET_KEY?: string;
  APP_URL: string;
};

/** Codes that mean the operator has something to fix; the rest are the visitor's failures. */
const OPERATOR_CODES = new Set([
  "network",
  "missing-input-secret",
  "invalid-input-secret",
  "internal-error",
  "bad-request",
]);

/** Lowercase, without the trailing dot a fully qualified name may carry. */
const host = (name: string): string => name.toLowerCase().replace(/\.$/, "");

/**
 * Whether an answer is good for this app and this form. Test secrets answer with a dummy hostname
 * and no action, so for them success alone counts.
 */
const accepted = (
  outcome: CaptchaOutcome,
  secret: string,
  appHost: string,
  action: CaptchaAction,
): boolean => {
  if (!outcome.success) return false;
  if (TURNSTILE_TEST_SECRETS.includes(secret)) return true;
  return host(outcome.hostname ?? "") === appHost && outcome.action === action;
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
 * Checks a form's `captcha` field with the service, and that the token was solved on this app's
 * host for this form. Undefined when captcha is off.
 * @param source Env values; the app's env by default.
 * @param fetcher Network access; tests pass a fake.
 * @param built The site key `next build` saw (next.config inlines it). Undefined outside a build.
 * @param report Error sink, injectable for tests. Gets only failures the operator must fix (a bad
 *   secret, the service down or slow), with the service's codes; never the token or the secret.
 * @throws When captcha is on but the build had other keys or none: its pages ask for no token
 *   (or the wrong one) and its CSP blocks the widget, so every form would fail without a word.
 */
export const captchaVerifier = (
  source: Source = env,
  fetcher: typeof fetch = fetch,
  built: string | undefined = process.env.CAPTCHA_BUILT_SITE_KEY,
  report: typeof reportError = reportError,
): ((form: FormData, headers: Headers, action: CaptchaAction) => Promise<boolean>) | undefined => {
  const secret = source.CAPTCHA_SECRET_KEY;
  const config = captchaConfig(source);
  if (!config || !secret) return undefined;
  if (built !== undefined && built !== config.siteKey)
    throw new Error(
      "CAPTCHA_SITE_KEY differs from the one the app was built with: rebuild with the captcha keys set",
    );
  const provider = providerOf(source.CAPTCHA_PROVIDER);
  const appHost = host(new URL(source.APP_URL).hostname);
  return async (form, headers, action) => {
    const token = form.get("captcha");
    if (typeof token !== "string" || !token) return false;
    const outcome = await provider.verify(secret, token, clientIp(headers), fetcher);
    if (outcome.codes.some((code) => OPERATOR_CODES.has(code))) {
      try {
        report("error", "captcha check failed", { area: "auth/captcha", codes: outcome.codes });
      } catch {
        // A broken sink must not turn a refused token into a server error.
      }
    }
    const ok = accepted(outcome, secret, appHost, action);
    // A good token for another host or form: rare from a bot (it needs our site key), common when
    // the app is also served on a host APP_URL does not name, so the operator hears of it.
    if (outcome.success && !ok) {
      try {
        report("warn", "captcha token for another host or form", {
          area: "auth/captcha",
          hostname: outcome.hostname,
          action: outcome.action,
          expected: { hostname: appHost, action },
        });
      } catch {
        // As above.
      }
    }
    return ok;
  };
};
