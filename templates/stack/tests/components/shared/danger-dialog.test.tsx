/**
 * @file danger-dialog.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Danger dialog: Cancel has focus, typed confirmation must match exactly, confirm runs once, a failure stays open with an alert, success closes and toasts.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DangerDialog } from "@/components/shared/danger-dialog";
import { getToasts, resetToasts } from "@/lib/feedback/toast-store";
import { act, render, stubDialog, stubMedia } from "../../_helpers/render";

const button = (name: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent === name) as HTMLButtonElement;
const type = (value: string) =>
  act(() => {
    const input = document.querySelector("input") as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const flush = () => act(async () => {});

let views: ReturnType<typeof render>[] = [];
const setup = (onConfirm: () => unknown, confirmText?: string) => {
  const onClose = vi.fn();
  views.push(
    render(
      <DangerDialog
        open
        onClose={onClose}
        title="Reset sample data"
        body="Every record comes back."
        confirmLabel="Reset"
        confirmText={confirmText}
        successMessage="Sample data reset"
        onConfirm={onConfirm}
      />,
    ),
  );
  return { onClose };
};

beforeEach(() => {
  stubMedia(["reduce"]);
  stubDialog();
});
afterEach(() => {
  for (const v of views) v.unmount();
  views = [];
  act(() => resetToasts());
  document.body.innerHTML = "";
});

describe("DangerDialog", () => {
  test("Cancel has the initial focus", () => {
    setup(vi.fn());
    expect(document.activeElement).toBe(button("Cancel"));
  });

  test("typed confirmation must match exactly", () => {
    setup(vi.fn(), "reset");
    expect(button("Reset").disabled).toBe(true);
    type("Reset");
    expect(button("Reset").disabled).toBe(true);
    type("reset");
    expect(button("Reset").disabled).toBe(false);
  });

  test("a double click confirms once; success closes and toasts", async () => {
    let finish = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((r) => (finish = r)));
    const { onClose } = setup(onConfirm);
    act(() => {
      button("Reset").click();
      button("Reset").click();
    });
    await flush();
    expect(onConfirm).toHaveBeenCalledOnce();
    await act(async () => finish());
    expect(onClose).toHaveBeenCalledOnce();
    expect(getToasts()[0]?.message).toBe("Sample data reset");
  });

  test("a failure stays open and shows the error", async () => {
    const { onClose } = setup(() => Promise.reject(new Error("Server said no")));
    act(() => button("Reset").click());
    await flush();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')?.textContent).toBe("Server said no");
    expect(button("Reset").disabled).toBe(false);
  });

  test("it cannot be cancelled while the action runs", async () => {
    const { onClose } = setup(() => new Promise(() => {}));
    act(() => button("Reset").click());
    await flush();
    expect(button("Cancel").disabled).toBe(true);
    act(() => {
      document.querySelector("dialog")?.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});
