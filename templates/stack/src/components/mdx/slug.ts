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
 * A slugger for one page: the second "Setup" becomes `setup-1`, and a later "Setup 1" becomes
 * `setup-1-1`, because every id it hands out is taken, suffixed ones too.
 * @returns A function from heading text to a unique id.
 */
export const createSlugger = (): ((text: string) => string) => {
  const used = new Set<string>();
  return (text) => {
    const base = slugify(text);
    let id = base;
    for (let n = 1; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
};
