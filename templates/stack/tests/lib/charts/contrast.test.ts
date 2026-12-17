/**
 * @file contrast.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the colour maths and holds every chart token to 3:1 on surface-1 in light and dark.
 * @whererun [SHARED]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { contrastRatio, deltaE, type Oklch, oklchToSrgb, parseOklch } from "@/lib/charts/contrast";

const theme = fs.readFileSync(path.join(process.cwd(), "src/app/theme.css"), "utf8");

/** The light and dark halves of a `light-dark(oklch(…), oklch(…))` token. */
const token = (name: string): [Oklch, Oklch] => {
  const m = new RegExp(
    `--color-${name}:\\s*light-dark\\((oklch\\([^)]*\\)),\\s*(oklch\\([^)]*\\))\\)`,
  ).exec(theme);
  if (!m) throw new Error(`missing token --color-${name}`);
  return [parseOklch(m[1] as string), parseOklch(m[2] as string)];
};

const CATEGORICAL = [1, 2, 3, 4, 5, 6].map((n) => `chart-${n}`);
const STRONG = [...CATEGORICAL, "chart-seq-5", "chart-div-neg", "chart-div-pos"];

describe("colour maths", () => {
  test("white on black is 21:1", () => {
    expect(contrastRatio([1, 1, 1], [0, 0, 0])).toBeCloseTo(21, 2);
  });

  test("oklch white and black convert to sRGB", () => {
    for (const c of oklchToSrgb([1, 0, 0])) expect(c).toBeCloseTo(1, 3);
    expect(oklchToSrgb([0, 0, 0])).toEqual([0, 0, 0]);
  });

  test("parseOklch reads percentages and rejects other colours", () => {
    expect(parseOklch("oklch(55% 0.1 200)")).toEqual([0.55, 0.1, 200]);
    expect(() => parseOklch("#fff")).toThrow();
  });
});

describe("chart tokens", () => {
  test("every scale exists", () => {
    for (const n of [
      ...CATEGORICAL,
      ...[1, 2, 3, 4, 5].map((i) => `chart-seq-${i}`),
      "chart-div-mid",
    ])
      expect(() => token(n)).not.toThrow();
  });

  test.each(STRONG)("%s is at least 3:1 on surface-1 in light and dark", (name) => {
    const surface = token("surface-1");
    const color = token(name);
    for (const mode of [0, 1]) {
      expect(
        contrastRatio(oklchToSrgb(color[mode]), oklchToSrgb(surface[mode])),
      ).toBeGreaterThanOrEqual(3);
    }
  });

  test("neighbouring categorical colours are easy to tell apart", () => {
    for (let i = 1; i < CATEGORICAL.length; i++) {
      const [a, b] = [token(CATEGORICAL[i - 1] as string), token(CATEGORICAL[i] as string)];
      for (const mode of [0, 1]) expect(deltaE(a[mode], b[mode])).toBeGreaterThanOrEqual(8);
    }
  });
});
