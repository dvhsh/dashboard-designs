/**
 * @file theme-switch.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Theme switch: cycles system, light, dark and back; pins and stores the choice.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { applyTheme, nextTheme, ThemeSwitch } from "@/components/shared/motion/theme-switch";
import { act, render, stubMedia } from "../../../_helpers/render";

describe("ThemeSwitch", () => {
  test("cycles and persists", () => {
    expect(nextTheme("system")).toBe("light");
    expect(nextTheme("dark")).toBe("system");
    stubMedia();
    const { container, unmount } = render(<ThemeSwitch />);
    const button = container.querySelector("button") as HTMLButtonElement;
    act(() => button.click());
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
    act(() => button.click());
    expect(document.documentElement.dataset.theme).toBe("dark");
    act(() => button.click());
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem("theme")).toBeNull();
    unmount();
  });

  test("the wipe starts from the click point", () => {
    stubMedia();
    const start = vi.fn((update: () => void) => update());
    Object.assign(document, { startViewTransition: start });
    const { container, unmount } = render(<ThemeSwitch />);
    const button = container.querySelector("button") as HTMLButtonElement;
    act(() => {
      button.dispatchEvent(
        new MouseEvent("click", { bubbles: true, clientX: 100, clientY: 50, detail: 1 }),
      );
    });
    const style = document.documentElement.style;
    expect(start).toHaveBeenCalledTimes(1);
    expect([style.getPropertyValue("--wipe-x"), style.getPropertyValue("--wipe-y")]).toEqual([
      "100px",
      "50px",
    ]);
    unmount();
    Reflect.deleteProperty(document, "startViewTransition");
    applyTheme("system");
  });

  test("without view transitions the theme still changes", () => {
    stubMedia();
    const { container, unmount } = render(<ThemeSwitch />);
    act(() => (container.querySelector("button") as HTMLButtonElement).click());
    expect(document.documentElement.dataset.theme).toBe("light");
    unmount();
    applyTheme("system");
  });

  test("starts from the stored choice", () => {
    applyTheme("dark");
    stubMedia();
    const { container, unmount } = render(<ThemeSwitch />);
    expect(container.textContent).toBe("Dark");
    unmount();
    applyTheme("system");
  });

  test("blocked storage does not throw", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    stubMedia();
    const { container, unmount } = render(<ThemeSwitch />);
    act(() => (container.querySelector("button") as HTMLButtonElement).click());
    expect(document.documentElement.dataset.theme).toBe("light");
    unmount();
    spy.mockRestore();
    get.mockRestore();
    delete document.documentElement.dataset.theme;
  });
});
