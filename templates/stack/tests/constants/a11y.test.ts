/**
 * @file a11y.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The accessibility statement's contact line: an email becomes mailto, a URL stays a link, nothing set gives no link.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { contactLine } from "@/constants/a11y";

describe("contactLine", () => {
  test("no contact gives text and no link", () => {
    expect(contactLine(undefined).href).toBeNull();
    expect(contactLine("").href).toBeNull();
  });
  test("an email becomes a mailto link", () => {
    expect(contactLine("a@b.c").href).toBe("mailto:a@b.c");
  });
  test("a URL stays a link", () => {
    expect(contactLine("https://x.y/help").href).toBe("https://x.y/help");
  });
  test("only http and https URLs become links", () => {
    expect(contactLine("javascript:alert(1)").href).toBeNull();
    expect(contactLine("help desk").href).toBeNull();
  });
});
