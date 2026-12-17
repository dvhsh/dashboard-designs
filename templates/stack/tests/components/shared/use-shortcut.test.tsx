/**
 * @file use-shortcut.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests useShortcut: it fires on its chord, stays quiet in text fields, during IME
 *   composition and under other modals, honours palette scope, and cleans up on unmount.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { PALETTE_ATTR, useShortcut } from "@/components/shared/use-shortcut";
import { render } from "../../_helpers/render";

vi.mock("@/constants/shortcuts", () => ({
  SHORTCUTS: [
    { id: "open", keys: ["Mod", "K"], label: "Open", group: "G", scope: "global" },
    { id: "help", keys: ["?"], label: "Help", group: "G", scope: "global" },
    { id: "inside", keys: ["Mod", "J"], label: "Inside", group: "G", scope: "palette" },
  ],
}));

const Probe = ({ id, on }: { id?: string; on: () => void }) => {
  useShortcut(id, on);
  return null;
};

const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(e);
  return e;
};

const modal = (attrs: Record<string, string>, tag = "div") => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  return el;
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useShortcut", () => {
  test("fires on chord", () => {
    const on = vi.fn();
    render(<Probe id="open" on={on} />);
    const e = press("k", { ctrlKey: true });
    expect(on).toHaveBeenCalledTimes(1);
    expect(e.defaultPrevented).toBe(true);
    press("k");
    expect(on).toHaveBeenCalledTimes(1);
  });

  test("ignores plain keys in fields", () => {
    const on = vi.fn();
    render(<Probe id="help" on={on} />);
    const input = document.createElement("input");
    document.body.append(input);
    const e = press("?", { shiftKey: true }, input);
    expect(on).not.toHaveBeenCalled();
    expect(e.defaultPrevented).toBe(false);
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    document.body.append(editable);
    press("?", { shiftKey: true }, editable);
    expect(on).not.toHaveBeenCalled();
  });

  test("mod chord fires in fields", () => {
    const on = vi.fn();
    render(<Probe id="open" on={on} />);
    const input = document.createElement("textarea");
    document.body.append(input);
    press("k", { ctrlKey: true }, input);
    expect(on).toHaveBeenCalledTimes(1);
  });

  test("ignores IME composition", () => {
    const on = vi.fn();
    render(<Probe id="open" on={on} />);
    press("k", { ctrlKey: true, isComposing: true });
    expect(on).not.toHaveBeenCalled();
  });

  test("quiet under other modals", () => {
    const on = vi.fn();
    render(<Probe id="open" on={on} />);
    const other = modal({ role: "dialog", "data-state": "open" });
    press("k", { ctrlKey: true });
    expect(on).not.toHaveBeenCalled();
    other.remove();

    const palette = modal({ role: "dialog", "data-state": "open", [PALETTE_ATTR]: "" });
    press("k", { ctrlKey: true });
    expect(on).toHaveBeenCalledTimes(1);
    palette.remove();

    const wrapper = modal({ "data-radix-popper-content-wrapper": "" });
    const popover = document.createElement("div");
    popover.setAttribute("role", "dialog");
    popover.setAttribute("data-state", "open");
    wrapper.append(popover);
    press("k", { ctrlKey: true });
    expect(on).toHaveBeenCalledTimes(2);
    wrapper.remove();

    const native = modal({ open: "" }, "dialog");
    press("k", { ctrlKey: true });
    expect(on).toHaveBeenCalledTimes(2);
    native.remove();

    const aria = modal({ "aria-modal": "true" });
    press("k", { ctrlKey: true });
    expect(on).toHaveBeenCalledTimes(2);
    aria.remove();
  });

  test("palette scope fires only with palette open", () => {
    const on = vi.fn();
    render(<Probe id="inside" on={on} />);
    press("j", { ctrlKey: true });
    expect(on).not.toHaveBeenCalled();
    modal({ role: "dialog", "data-state": "open", [PALETTE_ATTR]: "" });
    press("j", { ctrlKey: true });
    expect(on).toHaveBeenCalledTimes(1);
  });

  test("throws on unknown id", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe id="nope" on={() => {}} />)).toThrow('Unknown shortcut "nope"');
    spy.mockRestore();
  });

  test("removes listener on unmount", () => {
    const on = vi.fn();
    const r = render(<Probe id="open" on={on} />);
    r.unmount();
    press("k", { ctrlKey: true });
    expect(on).not.toHaveBeenCalled();
  });

  test("calls the latest handler", () => {
    const first = vi.fn();
    const second = vi.fn();
    const r = render(<Probe id="open" on={first} />);
    r.rerender(<Probe id="open" on={second} />);
    press("k", { ctrlKey: true });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe("useShortcut without an id", () => {
  test("binds nothing", () => {
    const on = vi.fn();
    render(<Probe id={undefined} on={on} />);
    press("k", { ctrlKey: true });
    expect(on).not.toHaveBeenCalled();
  });

  describe("useShortcut field detection", () => {
    test("plain keys fire from a checkbox or button input", () => {
      const on = vi.fn();
      render(<Probe id="help" on={on} />);
      for (const type of ["checkbox", "radio", "button"]) {
        const input = document.createElement("input");
        input.type = type;
        document.body.append(input);
        press("?", { shiftKey: true }, input);
      }
      expect(on).toHaveBeenCalledTimes(3);
    });
  });
});
