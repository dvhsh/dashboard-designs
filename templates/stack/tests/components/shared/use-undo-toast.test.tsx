/**
 * @file use-undo-toast.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Undo toast: each removal gets its own toast, Undo restores only its item, commit closes the toast, a failed commit brings the item back with an error, hovering holds the delete.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Toaster } from "@/components/shared/motion/toaster";
import { useUndoToast } from "@/components/shared/use-undo-toast";
import { UNDO_TIMEOUT_MS } from "@/constants/motion";
import { getToasts, resetToasts } from "@/lib/feedback/toast-store";
import { act, render, stubMedia } from "../../_helpers/render";

const { announce } = vi.hoisted(() => ({ announce: vi.fn(() => () => {}) }));
vi.mock("@/lib/feedback/announce", () => ({ announce }));

type Api = ReturnType<typeof useUndoToast<string>>;
let api: Api;
const Probe = ({ onCommit }: { onCommit: (s: string) => unknown }) => {
  api = useUndoToast<string>({ getId: (s) => s, getLabel: (s) => `Item ${s}`, onCommit });
  return null;
};

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const undoFor = (message: string) => getToasts().find((t) => t.message === message)?.action;
let views: ReturnType<typeof render>[] = [];
const setup = (onCommit: (s: string) => unknown) => {
  views = [render(<Toaster />), render(<Probe onCommit={onCommit} />)];
};

beforeEach(() => {
  vi.useFakeTimers();
  stubMedia(["reduce"]);
});
afterEach(() => {
  for (const v of views) v.unmount();
  act(() => resetToasts());
  announce.mockClear();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("useUndoToast", () => {
  test("remove hides the item and shows a toast with Undo", () => {
    setup(vi.fn());
    act(() => api.remove("a"));
    expect(api.isPending("a")).toBe(true);
    expect(getToasts()[0]?.message).toBe("Item a deleted");
    expect(undoFor("Item a deleted")?.label).toBe("Undo");
  });

  test("Undo restores only its own item and announces it", () => {
    const onCommit = vi.fn();
    setup(onCommit);
    act(() => api.remove("a"));
    act(() => api.remove("b"));
    expect(getToasts()).toHaveLength(2);
    act(() =>
      document.querySelectorAll<HTMLButtonElement>("li")[1]?.querySelector("button")?.click(),
    );
    expect(api.isPending("a")).toBe(false);
    expect(api.isPending("b")).toBe(true);
    expect(announce).toHaveBeenCalledWith("Restored Item a", { assertive: false });
    wait(UNDO_TIMEOUT_MS);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith("b");
  });

  test("commit closes the toast", () => {
    setup(vi.fn());
    act(() => api.remove("a"));
    wait(UNDO_TIMEOUT_MS);
    expect(getToasts()).toHaveLength(0);
    expect(api.isPending("a")).toBe(false);
  });

  test("a failed commit brings the item back and shows an error", async () => {
    setup(() => Promise.reject(new Error("nope")));
    act(() => api.remove("a"));
    await act(async () => {
      vi.advanceTimersByTime(UNDO_TIMEOUT_MS);
      await Promise.resolve();
    });
    expect(api.isPending("a")).toBe(false);
    expect(getToasts()[0]).toMatchObject({ kind: "error", message: "Couldn't delete Item a" });
  });

  test("hovering the toasts holds the delete", () => {
    const onCommit = vi.fn();
    setup(onCommit);
    act(() => api.remove("a"));
    wait(3000);
    act(() => {
      document.querySelector("ol")?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    });
    wait(UNDO_TIMEOUT_MS * 2);
    expect(onCommit).not.toHaveBeenCalled();
    act(() => {
      document
        .querySelector("ol")
        ?.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: null }));
    });
    wait(UNDO_TIMEOUT_MS - 3000);
    expect(onCommit).toHaveBeenCalledOnce();
  });
});
