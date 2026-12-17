/**
 * @file dialog.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Dialog: opens modally, Escape and a backdrop click close it, focus goes back to the opener.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { act, render, stubDialog } from "../../_helpers/render";

let calls: ReturnType<typeof stubDialog>;

beforeEach(() => {
  calls = stubDialog();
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
    <Dialog open={open} onClose={onClose} title="Delete" description="Gone for good">
      <p>body</p>
    </Dialog>
  );
  const view = render(ui(true));
  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  return { opener, onClose, view, dialog, ui };
};

describe("Dialog", () => {
  test("opens modally, labelled by its title and description", () => {
    const { dialog } = setup();
    expect(calls.showModal).toBe(1);
    const title = document.getElementById(dialog.getAttribute("aria-labelledby") ?? "");
    const desc = document.getElementById(dialog.getAttribute("aria-describedby") ?? "");
    expect(title?.textContent).toBe("Delete");
    expect(desc?.textContent).toBe("Gone for good");
  });

  test("Escape (cancel) calls onClose", () => {
    const { dialog, onClose } = setup();
    const cancel = new Event("cancel", { cancelable: true });
    act(() => {
      dialog.dispatchEvent(cancel);
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(cancel.defaultPrevented).toBe(true);
  });

  test("a click on the backdrop closes; a click inside does not", () => {
    const { dialog, onClose } = setup();
    act(() => dialog.querySelector("p")?.click());
    expect(onClose).not.toHaveBeenCalled();
    act(() => dialog.click());
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("closing gives focus back to the opener", () => {
    const { opener, view, ui } = setup();
    (document.querySelector("dialog p") as HTMLElement).tabIndex = -1;
    (document.querySelector("dialog p") as HTMLElement).focus();
    view.rerender(ui(false));
    expect(calls.close).toBe(1);
    expect(document.activeElement).toBe(opener);
  });

  test("focus goes to <main> when the opener is hidden by then (Menu at a wider screen)", () => {
    const main = document.createElement("main");
    main.id = "main";
    document.body.append(main);
    const { opener, view, ui } = setup();
    Object.assign(opener, { checkVisibility: () => false });
    view.rerender(ui(false));
    expect(document.activeElement).toBe(main);
  });
});
