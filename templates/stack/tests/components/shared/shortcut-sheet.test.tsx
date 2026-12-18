/**
 * @file shortcut-sheet.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the shortcut sheet: ? opens a list of every registered shortcut with its
 *   keys, and ? typed into a field does not.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { ShortcutSheet } from "@/components/shared/shortcut-sheet";
import { SHORTCUTS } from "@/constants/shortcuts";
import { english } from "../../_helpers/i18n";
import { act, render } from "../../_helpers/render";

const key = (target: EventTarget = document) =>
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { key: "?", shiftKey: true, bubbles: true, cancelable: true }),
    );
  });

beforeEach(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollIntoView = () => {};
});

const mounted: { unmount: () => void }[] = [];

afterEach(() => {
  for (const r of mounted.splice(0)) r.unmount();
  document.body.innerHTML = "";
});

describe("ShortcutSheet", () => {
  test("? opens a list of every SHORTCUTS label with formatted keys", () => {
    mounted.push(render(<ShortcutSheet />));
    key();
    const text = document.querySelector('[role="dialog"]')?.textContent ?? "";
    for (const s of SHORTCUTS) expect(text).toContain(english()(s.label));
    expect(text).toContain("Ctrl K");
  });

  test("? typed in an input does not open it", () => {
    const r = render(<ShortcutSheet />);
    mounted.push(r);
    const input = document.createElement("input");
    r.container.append(input);
    key(input);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
