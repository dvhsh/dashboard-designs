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

describe("mail theme", () => {
  test("every mail token equals the light value in theme.css", () => {
    for (const [name, value] of Object.entries(MAIL_TOKENS)) expect(value, name).toBe(light(name));
  });

  test("converts to six-digit hex", () => {
    expect(toHex([1, 0, 0])).toBe("#ffffff");
    expect(toHex([0, 0, 0])).toBe("#000000");
    for (const hex of Object.values(MAIL_COLORS)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });
});
