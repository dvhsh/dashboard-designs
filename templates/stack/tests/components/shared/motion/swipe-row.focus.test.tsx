/**
 * @file swipe-row.focus.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Swipe row: keyboard focus opens the actions, and leaving them closes the row.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { SwipeRow } from "@/components/shared/motion/swipe-row";
import { act, render, stubMedia } from "../../../_helpers/render";

describe("SwipeRow focus", () => {
  test("opens on focus, closes when focus leaves", () => {
    stubMedia();
    const view = render(
      <div>
        <SwipeRow actions={[{ label: "Archive", onAction: () => {} }]}>row</SwipeRow>
        <a href="/x">next</a>
      </div>,
    );
    const row = view.container.querySelector("[data-open]") as HTMLElement;
    act(() => (view.container.querySelector("button") as HTMLButtonElement).focus());
    expect(row.getAttribute("data-open")).toBe("true");
    act(() => (view.container.querySelector("a") as HTMLAnchorElement).focus());
    expect(row.getAttribute("data-open")).toBe("false");
    view.unmount();
  });
});
