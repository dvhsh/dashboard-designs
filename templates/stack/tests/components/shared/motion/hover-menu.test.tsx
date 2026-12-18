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

  test("ArrowRight moves focus into the submenu; Escape closes it and returns focus", () => {
    render(<HoverMenu items={items} />);
    button("Export").focus();
    act(() => {
      button("Export").dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    const panel = document.querySelector("[data-submenu]") as HTMLElement;
    expect(panel.contains(document.activeElement)).toBe(true);
    act(() => {
      panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(document.body.textContent).not.toContain("Export as file");
    expect(document.activeElement).toBe(button("Export"));
  });

  test("uses the disclosure pattern: expanded and controls, no menu popup claim", () => {
    render(<HoverMenu items={items} />);
    act(() => button("Share").click());
    expect(button("Share").hasAttribute("aria-haspopup")).toBe(false);
    expect(
      document.getElementById(button("Share").getAttribute("aria-controls") ?? ""),
    ).not.toBeNull();
  });
});
