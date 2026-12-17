/**
 * @file a11y.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The accessibility statement's facts: the conformance target, the review date, known limitations, and how the contact line reads.
 * @whererun [SHARED]
 */

/** What /accessibility states. The app owner keeps it true and signs docs/a11y/acr.md. */
export const A11Y_STATEMENT = {
  target: "WCAG 2.2 level AA",
  reviewed: "2026-12-17",
  /** Parts known not to meet the target, in plain words. Empty when none are known. */
  limitations: [] as string[],
};

/**
 * How people reach the team about accessibility.
 * @param contact A11Y_CONTACT: an email or an http(s) URL, or unset. Anything else is shown as
 *   text, never as a link.
 */
export const contactLine = (contact: string | undefined): { href: string | null; text: string } => {
  const fallback = { href: null, text: "Use the app's usual support channel." };
  if (!contact) return fallback;
  if (/^[^\s@:/]+@[^\s@:/]+$/.test(contact)) return { href: `mailto:${contact}`, text: contact };
  if (/^https?:\/\//.test(contact)) return { href: contact, text: contact };
  return { href: null, text: contact };
};
