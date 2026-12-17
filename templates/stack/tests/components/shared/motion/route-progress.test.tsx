/**
 * @file route-progress.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Route progress: which clicks start a navigation.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { isNavigation } from "@/components/shared/motion/route-progress";

const here = new URL("https://app.test/overview?a=1");
const click = (over: Partial<MouseEvent> = {}) =>
  ({
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    ...over,
  }) as MouseEvent;
const link = (href: string, attrs: Record<string, string> = {}) => {
  const a = document.createElement("a");
  a.href = href;
  for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
  return a;
};

describe("isNavigation", () => {
  test("same-origin plain click to another page", () => {
    expect(isNavigation(click(), link("https://app.test/users"), here)).toBe(true);
    expect(isNavigation(click(), link("https://app.test/overview?a=2"), here)).toBe(true);
  });

  test("not new tabs, other sites, downloads, hashes or the same page", () => {
    expect(isNavigation(click({ metaKey: true }), link("https://app.test/users"), here)).toBe(
      false,
    );
    expect(isNavigation(click(), link("https://app.test/users", { target: "_blank" }), here)).toBe(
      false,
    );
    expect(isNavigation(click(), link("https://other.test/users"), here)).toBe(false);
    expect(isNavigation(click(), link("https://app.test/f.csv", { download: "" }), here)).toBe(
      false,
    );
    expect(isNavigation(click(), link("https://app.test/overview?a=1#x"), here)).toBe(false);
    expect(
      isNavigation(click({ defaultPrevented: true }), link("https://app.test/users"), here),
    ).toBe(false);
  });
});
