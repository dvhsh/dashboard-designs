/**
 * @file theme.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Borders are translucent except under more contrast; dark mode mutes colour; headlines set tight and body text open.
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

/** Lightness, chroma of each arm of `--color-<name>: light-dark(...)`. */
const arms = (name: string): [number, number][] => {
  const value = new RegExp(`--color-${name}:\\s*light-dark\\((.+)\\);`).exec(css)?.[1] ?? "";
  return [...value.matchAll(/oklch\(([\d.]+)\s+([\d.]+)/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);
};

describe("dark mode", () => {
  test.each(["accent", "danger", "warning", "success"])("%s is less saturated in dark", (name) => {
    const [light, dark] = arms(name);
    expect(light).toBeDefined();
    expect(dark?.[1]).toBeLessThan(light?.[1] ?? 0);
  });
});

/** px value of a `--text-<step>` token or its line height. */
const px = (token: string) => Number(new RegExp(`${token}:\\s*([\\d.]+)px`).exec(css)?.[1]);

describe("type", () => {
  test.each(["xl", "2xl", "3xl"])("text-%s headlines set tight (at most 1.25)", (step) => {
    expect(px(`--text-${step}--line-height`) / px(`--text-${step}`)).toBeLessThanOrEqual(1.25);
  });

  test("body text sets open (at least 1.4)", () => {
    expect(px("--text-base--line-height") / px("--text-base")).toBeGreaterThanOrEqual(1.4);
  });
});
