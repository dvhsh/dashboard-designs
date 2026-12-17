/**
 * @file pending-button.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Pending button: one run per press while pending, aria-busy, a spinner only after DURATION.base, errors become error toasts.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { PendingButton } from "@/components/shared/pending-button";
import { DURATION } from "@/constants/motion";
import { getToasts, resetToasts } from "@/lib/feedback/toast-store";
import { act, render, stubMedia } from "../../_helpers/render";

let view: ReturnType<typeof render> | undefined;
const btn = () => document.querySelector("button") as HTMLButtonElement;

beforeEach(() => {
  vi.useFakeTimers();
  stubMedia(["reduce"]);
});
afterEach(() => {
  view?.unmount();
  act(() => resetToasts());
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("PendingButton", () => {
  test("runs once while pending, shows busy, and a late spinner", async () => {
    let finish = () => {};
    const action = vi.fn(() => new Promise<void>((r) => (finish = r)));
    view = render(<PendingButton action={action}>Save</PendingButton>);
    act(() => {
      btn().click();
      btn().click();
    });
    await act(async () => {});
    expect(action).toHaveBeenCalledOnce();
    expect(btn().getAttribute("aria-busy")).toBe("true");
    expect(btn().querySelector("[data-spinner]")).toBeNull();
    act(() => vi.advanceTimersByTime(DURATION.base * 1000));
    expect(btn().querySelector("[data-spinner]")).not.toBeNull();
    await act(async () => finish());
    expect(btn().getAttribute("aria-busy")).toBe("false");
    expect(btn().querySelector("[data-spinner]")).toBeNull();
    act(() => btn().click());
    expect(action).toHaveBeenCalledTimes(2);
  });

  test("a thrown error becomes an error toast", async () => {
    view = render(
      <PendingButton action={() => Promise.reject(new Error("Save failed"))}>Save</PendingButton>,
    );
    act(() => btn().click());
    await act(async () => {});
    expect(getToasts()[0]).toMatchObject({ kind: "error", message: "Save failed" });
  });
});
