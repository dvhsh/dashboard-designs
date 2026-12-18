/**
 * @file save-consent.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Stores a cookie choice in the browser and tells the page, so measuring starts or stops at once.
 * @whererun [CLIENT]
 */

import { CONSENT_COOKIE, CONSENT_MAX_AGE, type Consent, consentValue } from "@/lib/legal/consent";

/** The event fired on the window when the choice changes. */
export const CONSENT_EVENT = "consentchange";

/**
 * Stores a choice for a year: readable by the page (the banner sets it), Lax and, on https, Secure.
 * @param choice The choice.
 */
export const saveConsent = (choice: Consent): void => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  // biome-ignore lint/suspicious/noDocumentCookie: one first-party cookie, set where the choice is made.
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(consentValue(choice))}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(CONSENT_EVENT));
};
