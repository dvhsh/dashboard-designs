/**
 * @file provider.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The shape a captcha service fits: its script, drawing the widget and
 *   checking a token. A new service is one file like turnstile.ts plus a line in providers.ts and
 *   in constants/captcha.ts (its CSP sources).
 * @whererun [SHARED]
 */

import type { CaptchaAction } from "@/constants/captcha";

/** invisible: the widget shows only when the service needs the person. interactive: always. */
export type CaptchaMode = "invisible" | "interactive";

/** What the widget needs to draw. */
export type CaptchaRenderOptions = {
  siteKey: string;
  mode: CaptchaMode;
  locale: string;
  /** The form this token is for; the server checks it. */
  action: CaptchaAction;
  /** Called with each new token, and with "" when a token expires or the widget fails. */
  onToken: (token: string) => void;
};

/**
 * What the service said about a token. A failed or timed-out request and an error status come
 * back as `{ success: false, codes: ["network"] }`.
 */
export type CaptchaOutcome = {
  success: boolean;
  hostname?: string;
  action?: string;
  codes: string[];
};

/** One captcha service. */
export type CaptchaProvider = {
  /** Script URL, loaded once on pages that render the widget. */
  script: string;
  /** The global the script defines when it is ready. */
  ready: () => boolean;
  /** Draws the widget into el. Returns a reset that clears the token and asks for a new one. */
  render: (el: HTMLElement, options: CaptchaRenderOptions) => () => void;
  /** The service's verdict on a token. Never throws; gives up after CAPTCHA_VERIFY_TIMEOUT_MS. */
  verify: (
    secret: string,
    token: string,
    ip?: string,
    fetcher?: typeof fetch,
  ) => Promise<CaptchaOutcome>;
};
