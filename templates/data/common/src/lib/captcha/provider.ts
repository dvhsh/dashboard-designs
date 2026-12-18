/**
 * @file provider.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The shape a captcha service fits: its script, its CSP sources, drawing the widget and
 *   checking a token. A new service is one file like turnstile.ts plus a line in providers.ts.
 * @whererun [SHARED]
 */

/** invisible: the widget shows only when the service needs the person. interactive: always. */
export type CaptchaMode = "invisible" | "interactive";

/** Sources the provider adds to the CSP, by directive. */
export type CaptchaCsp = { script: string[]; frame: string[]; connect: string[] };

/** What the widget needs to draw. */
export type CaptchaRenderOptions = {
  siteKey: string;
  mode: CaptchaMode;
  locale: string;
  /** Called with each new token, and with "" when a token expires or the widget fails. */
  onToken: (token: string) => void;
};

/** One captcha service. */
export type CaptchaProvider = {
  /** Script URL, loaded once on pages that render the widget. */
  script: string;
  /** The global the script defines when it is ready. */
  ready: () => boolean;
  csp: CaptchaCsp;
  /** Draws the widget into el. Returns a reset that clears the token and asks for a new one. */
  render: (el: HTMLElement, options: CaptchaRenderOptions) => () => void;
  /** True only for a valid, unused token. Any failure answers false. */
  verify: (secret: string, token: string, ip?: string, fetcher?: typeof fetch) => Promise<boolean>;
};
