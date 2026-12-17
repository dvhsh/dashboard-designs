/**
 * @file slug.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Heading ids for help pages: lowercase words joined by dashes, unique within one page.
 * @whererun [SHARED]
 */

/** Id for text with no letters or digits. */
const FALLBACK = "section";

/**
 * A URL fragment for heading text.
 * @param text The heading's text.
 * @returns Lowercase letters and digits joined by single dashes, or "section".
 */
export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || FALLBACK;

/**
 * A slugger for one page: the second "Setup" becomes `setup-1`.
 * @returns A function from heading text to a unique id.
 */
export const createSlugger = (): ((text: string) => string) => {
  const seen = new Map<string, number>();
  return (text) => {
    const base = slugify(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
};
