/**
 * @file theme.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Borders are translucent so they take on the surface beneath, except when more contrast is asked for.
 * @whererun [SERVER]
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/theme.css"), "utf8");
const borders = [...css.matchAll(/--color-border:\s*light-dark\((.+)\);/g)].map((m) => m[1]);
const contrast = css.slice(css.indexOf("@media (prefers-contrast: more)"));

describe("border token", () => {
  test("both schemes carry an alpha", () => {
    const arms = borders[0]?.split(/,\s*(?=oklch)/) ?? [];
    expect(arms).toHaveLength(2);
    for (const arm of arms) expect(arm).toMatch(/\/\s*0?\.\d+\s*\)$/);
  });

  test("more contrast keeps a solid border", () => {
    const solid = /--color-border:\s*light-dark\((.+)\);/.exec(contrast)?.[1] ?? "";
    expect(solid).not.toBe("");
    expect(solid).not.toContain("/");
  });
});
