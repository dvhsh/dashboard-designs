/**
 * @file headings.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Heading outline rules for the accessibility bench: one h1 and no skipped levels.
 * @whererun [SERVER]
 */

/**
 * Outline problems in a page's heading levels, in document order.
 * @param levels Levels of the headings a screen reader hears (h1-h6 and role="heading").
 */
export const headingFindings = (levels: number[]): string[] => {
  const out: string[] = [];
  const ones = levels.filter((level) => level === 1).length;
  if (ones !== 1) out.push(`${ones} h1 elements, expected 1`);
  levels.forEach((level, i) => {
    const before = levels[i - 1] ?? 0;
    if (level > before + 1) out.push(`heading jumps from h${before} to h${level}`);
  });
  return out;
};
