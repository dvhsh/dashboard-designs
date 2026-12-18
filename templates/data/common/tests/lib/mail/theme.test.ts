/**
 * @file theme.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The mail colours match the light half of the same tokens in theme.css.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { MAIL_COLORS, MAIL_TOKENS, toHex } from "@/lib/mail/theme";

const theme = fs.readFileSync(path.join(process.cwd(), "src/app/theme.css"), "utf8");

/** The light half of a token: `light-dark(oklch(…), …)` or a plain `oklch(…)`. */
const light = (name: string): string => {
  const m = new RegExp(`--color-${name}:\\s*(?:light-dark\\()?(oklch\\([^)]*\\))`).exec(theme);
  if (!m) throw new Error(`missing token --color-${name}`);
  return m[1] as string;
};

/** `oklch(L C H / A)` parts; A is 1 when absent. */
const parts = (value: string): number[] => {
  const [l, c, h, a = 1] = value
    .replace(/oklch\(|\)|\//g, " ")
    .trim()
    .split(/\s+/)
    .map(Number);
  return [l, c, h, a] as number[];
};

describe("mail theme", () => {
  test("every solid mail token equals the light value in theme.css", () => {
    for (const [name, value] of Object.entries(MAIL_TOKENS))
      if (parts(light(name))[3] === 1) expect(value, name).toBe(light(name));
  });

  // Mail clients drop alpha, so a translucent token is sent solid: flattened over the card.
  test("a translucent token is solid in mail and matches it over surface-1", () => {
    const card = parts(light("surface-1"));
    for (const [name, value] of Object.entries(MAIL_TOKENS)) {
      const [l, c, h, a] = parts(light(name));
      if (a === 1) continue;
      const [ml, mc, mh, ma] = parts(value);
      expect(ma, name).toBe(1);
      expect(ml, name).toBeCloseTo(a * l + (1 - a) * (card[0] as number), 2);
      expect(mc, name).toBeCloseTo(a * c, 2);
      expect(mh, name).toBe(h);
    }
  });

  test("converts to six-digit hex", () => {
    expect(toHex([1, 0, 0])).toBe("#ffffff");
    expect(toHex([0, 0, 0])).toBe("#000000");
    for (const hex of Object.values(MAIL_COLORS)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });
});
