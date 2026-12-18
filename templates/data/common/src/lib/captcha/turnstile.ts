/**
 * @file turnstile.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cloudflare Turnstile. Invisible mode hides the widget until Cloudflare needs the
 *   person; the widget mode set on the site key in the Cloudflare dashboard decides the rest.
 * @whererun [SHARED]
 */

import type { CaptchaProvider } from "./provider";

const ORIGIN = "https://challenges.cloudflare.com";
export const TURNSTILE_VERIFY_URL = `${ORIGIN}/turnstile/v0/siteverify`;

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
};
const api = (): TurnstileApi | undefined =>
  (globalThis as { turnstile?: TurnstileApi }).turnstile;

/**
 * The language Turnstile draws in. The test language has no Turnstile translation.
 * @param locale The page's locale.
 */
export const turnstileLanguage = (locale: string): string => (locale === "en-XA" ? "en" : locale);

export const turnstile: CaptchaProvider = {
  script: `${ORIGIN}/turnstile/v0/api.js?render=explicit`,
  ready: () => Boolean(api()),
  csp: { script: [ORIGIN], frame: [ORIGIN], connect: [ORIGIN] },
  render: (el, { siteKey, mode, locale, onToken }) => {
    const widget = api();
    if (!widget) return () => {};
    const id = widget.render(el, {
      sitekey: siteKey,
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
      const res = await fetcher(TURNSTILE_VERIFY_URL, { method: "POST", body });
      if (!res.ok) return false;
      return ((await res.json()) as { success?: boolean }).success === true;
    } catch {
      return false;
    }
  },
};
