/**
 * @file checks.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The ids of every bench:a11y check. Findings are prefixed with one, and docs/a11y/acr.md names them as proof (`bench:<id>`).
 * @whererun [SERVER]
 */

/** Every bench:a11y check id. */
export const A11Y_CHECKS = [
  "axe",
  "headings",
  "keyboard",
  "forced-colors",
  "reflow",
  "text-resize",
  "text-spacing",
  "target-size",
  "popovers",
] as const;

/** One check id. */
export type A11yCheck = (typeof A11Y_CHECKS)[number];
