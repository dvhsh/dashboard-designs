/**
 * @file hover-menu.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description HoverMenu: an item opens its submenu by click or ArrowRight, and leaving the menu closes it.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test } from "vitest";
import { HoverMenu } from "@/components/shared/motion/hover-menu";
import { act, render } from "../../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

const items = [
  { id: "a", label: "Export", submenu: <p>Export as file</p> },
  { id: "b", label: "Share", submenu: <p>Share as link</p> },
];
const button = (name: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent === name) as HTMLButtonElement;

describe("HoverMenu", () => {
  test("click opens the item's submenu and marks it expanded", () => {
    render(<HoverMenu items={items} />);
    act(() => button("Share").click());
    expect(document.body.textContent).toContain("Share as link");
    expect(button("Share").getAttribute("aria-expanded")).toBe("true");
  });

  test("ArrowRight opens it from the keyboard", () => {
    render(<HoverMenu items={items} />);
    act(() => {
      button("Export").dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    expect(document.body.textContent).toContain("Export as file");
  });
});
