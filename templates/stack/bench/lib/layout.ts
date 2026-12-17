/**
 * @file layout.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reflow (WCAG 1.4.10) and clipping (1.4.4 text resize, 1.4.12 text spacing) findings.
 * @whererun [SERVER]
 */

/** Reflow viewport in CSS px (WCAG 1.4.10). */
export const REFLOW_VIEWPORT = { width: 320, height: 256 };

/**
 * A finding when the page scrolls sideways, else null.
 * @param m The scrolling element's widths.
 */
export const reflowFinding = (m: { scrollWidth: number; clientWidth: number }): string | null =>
  m.scrollWidth > m.clientWidth
    ? `reflow: page is ${m.scrollWidth}px wide at ${m.clientWidth}px`
    : null;

/** A box with overflow hidden, as measured. */
export type ClipBox = {
  label: string;
  scrollHeight: number;
  clientHeight: number;
  hasText: boolean;
};

/**
 * Boxes that cut off their text.
 * @param boxes Boxes with overflow hidden.
 */
export const clipFindings = (boxes: ClipBox[]): string[] =>
  boxes
    .filter((b) => b.hasText && b.scrollHeight > b.clientHeight)
    .map((b) => `clipped: ${b.label}`);
