/**
 * @file skip-link.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The skip link moves focus to the main that shows, even when Next keeps earlier pages (and their `<main id="main">`) mounted but hidden ahead of it.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test } from "vitest";
import { SkipLink } from "@/components/shared/skip-link";
import { act, render } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("SkipLink", () => {
  test("focuses the visible main, not a hidden one earlier in the document", () => {
    const view = render(
      <>
        <SkipLink />
        <div style={{ display: "none" }}>
          <main id="main">old page</main>
        </div>
        <main id="main">current page</main>
      </>,
    );
    const link = view.container.querySelector("a") as HTMLAnchorElement;
    act(() => link.click());
    expect(document.activeElement?.textContent).toBe("current page");
  });
});
