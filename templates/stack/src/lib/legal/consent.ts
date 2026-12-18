/**
 * @file consent.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cookie that records cookie consent. Essential cookies (session, locale, this one) need none; analytics waits for it. Anything unreadable counts as no answer yet.
 * @whererun [SHARED]
 */

/** The cookie's name. */
export const CONSENT_COOKIE = "consent";

/** A year, in seconds: how long a choice is kept. */
export const CONSENT_MAX_AGE = 31_536_000;

/** What the person chose. */
export type Consent = { analytics: boolean };

/**
 * The cookie value for a choice.
 * @param choice The choice.
 */
export const consentValue = ({ analytics }: Consent): string =>
  `v1.analytics=${analytics ? "yes" : "no"}`;

/**
 * The choice in a cookie value, or null when there is none (or it cannot be read).
 * @param raw The cookie's value.
 */
export const parseConsent = (raw: string | undefined | null): Consent | null => {
  const m = /^v1\.analytics=(yes|no)$/.exec(raw ?? "");
  return m ? { analytics: m[1] === "yes" } : null;
};
