/**
 * @file visible-main.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description visibleMain skips mains in hidden trees (Next keeps visited pages mounted) and makes the one it finds focusable.
 * @whererun [CLIENT]
 * @vitest-environment jsdom
 */

import { afterEach, describe, expect, test } from "vitest";
import { visibleMain } from "@/utils/visible-main";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("visibleMain", () => {
  test("skips a main inside a display: none or hidden tree", () => {
    document.body.innerHTML = `
      <div style="display: none"><main id="main">a</main></div>
      <div hidden><main id="main">b</main></div>
      <main id="main">c</main>`;
    const main = visibleMain();
    expect(main?.textContent).toBe("c");
    expect(main?.tabIndex).toBe(-1);
  });

  test("null when no main shows", () => {
    document.body.innerHTML = `<div hidden><main>a</main></div>`;
    expect(visibleMain()).toBeNull();
  });
});
