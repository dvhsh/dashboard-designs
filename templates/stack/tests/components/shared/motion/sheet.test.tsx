/**
 * @file sheet.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sheet: a close button and Escape both close it, and focus returns to the opener.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Sheet } from "@/components/shared/motion/sheet";
import { act, render, stubDialog, stubMedia } from "../../../_helpers/render";

beforeEach(() => {
  stubDialog();
  stubMedia();
});
afterEach(() => {
  document.body.innerHTML = "";
});

const setup = () => {
  const opener = document.createElement("button");
  document.body.append(opener);
  opener.focus();
  const onClose = vi.fn();
  const ui = (open: boolean) => (
    <Sheet open={open} onClose={onClose} title="Menu" side="bottom">
      <p>body</p>
    </Sheet>
  );
  const view = render(ui(true));
  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  return { opener, onClose, view, dialog, ui };
};

describe("Sheet", () => {
  test("shows its title and children in an open dialog", () => {
    const { dialog } = setup();
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(dialog.textContent).toContain("Menu");
    expect(dialog.textContent).toContain("body");
  });

  test("the Close button calls onClose", () => {
    const { dialog, onClose } = setup();
    const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close"]');
    act(() => close?.click());
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("Escape calls onClose", () => {
    const { dialog, onClose } = setup();
    act(() => {
      dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("closing returns focus to the opener", () => {
    const { opener, view, ui } = setup();
    view.rerender(ui(false));
    expect(document.activeElement).toBe(opener);
  });
});
