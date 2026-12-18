/**
 * @file turnstile.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cloudflare Turnstile. Invisible mode hides the widget until Cloudflare needs the
 *   person; the widget mode set on the site key in the Cloudflare dashboard decides the rest.
 * @whererun [SHARED]
 */

import { CAPTCHA_VERIFY_TIMEOUT_MS, TURNSTILE_ORIGIN } from "@/constants/captcha";
import type { CaptchaOutcome, CaptchaProvider } from "./provider";

const ORIGIN = TURNSTILE_ORIGIN;
export const TURNSTILE_VERIFY_URL = `${ORIGIN}/turnstile/v0/siteverify`;

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
};
const NETWORK: CaptchaOutcome = { success: false, codes: ["network"] };

type Siteverify = {
  success?: boolean;
  "error-codes"?: string[];
  hostname?: string;
  action?: string;
};

const api = (): TurnstileApi | undefined => (globalThis as { turnstile?: TurnstileApi }).turnstile;

/**
 * The language Turnstile draws in. English pages (the test language too) ask for English; any
 * other locale lets Turnstile follow the browser, because its language codes are not ours and an
 * unknown one makes the widget fail.
 * @param locale The page's locale.
 */
export const turnstileLanguage = (locale: string): string =>
  locale === "en" || locale === "en-XA" ? "en" : "auto";

export const turnstile: CaptchaProvider = {
  script: `${ORIGIN}/turnstile/v0/api.js?render=explicit`,
  ready: () => Boolean(api()),
  render: (el, { siteKey, mode, locale, action, onToken }) => {
    const widget = api();
    if (!widget) return () => {};
    const id = widget.render(el, {
      sitekey: siteKey,
      action,
      appearance: mode === "invisible" ? "interaction-only" : "always",
      language: turnstileLanguage(locale),
      theme: "auto",
      callback: onToken,
      "expired-callback": () => onToken(""),
      "error-callback": () => onToken(""),
    });
    return () => {
      onToken("");
      widget.reset(id);
    };
  },
  verify: async (secret, token, ip, fetcher = fetch) => {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    try {
      const res = await fetcher(TURNSTILE_VERIFY_URL, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(CAPTCHA_VERIFY_TIMEOUT_MS),
      });
      if (!res.ok) return NETWORK;
      const data = (await res.json()) as Siteverify;
      return {
        success: data.success === true,
        hostname: data.hostname,
        action: data.action,
        codes: Array.isArray(data["error-codes"]) ? data["error-codes"] : [],
      };
    } catch {
      return NETWORK;
    }
  },
};
