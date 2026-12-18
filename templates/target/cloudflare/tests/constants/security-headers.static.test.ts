/**
 * @file security-headers.static.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description public/_headers gives the files Workers Static Assets serves (they never reach
 *   Next, so next.config's headers skip them) the same security headers as every other response, less the CSP.
 * @whererun [SERVER]
 */

import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { securityHeaders } from "@/constants/security-headers";

/** Each path rule in public/_headers, with its headers. */
const rules = (): Map<string, Map<string, string>> => {
  const out = new Map<string, Map<string, string>>();
  let current: Map<string, string> | undefined;
  for (const line of readFileSync("public/_headers", "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      out.set(line.trim(), current);
      continue;
    }
    const at = line.indexOf(":");
    current?.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }
  return out;
};

describe("public/_headers", () => {
  test("every static file carries the production security headers, less the CSP", () => {
    // The CSP follows build-time captcha keys, and a script, style or font ignores it.
    const expected = securityHeaders(false).filter((h) => h.key !== "Content-Security-Policy");
    expect(Object.fromEntries(rules().get("/*") ?? [])).toEqual(
      Object.fromEntries(expected.map((h) => [h.key, h.value])),
    );
  });

  test("hashed build files are cached for a year", () => {
    expect(rules().get("/_next/static/*")?.get("Cache-Control")).toBe(
      "public, max-age=31536000, immutable",
    );
  });
});
