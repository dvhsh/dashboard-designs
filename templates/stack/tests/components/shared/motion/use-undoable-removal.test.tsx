/**
 * @file use-undoable-removal.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Undoable removal: undo inside the window restores, after it does nothing; unmount commits what is pending.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  type UndoableRemoval,
  useUndoableRemoval,
} from "@/components/shared/motion/use-undoable-removal";
import { UNDO_TIMEOUT_MS } from "@/constants/motion";
import { act, render } from "../../../_helpers/render";

let api: UndoableRemoval<string>;
const Probe = ({ onCommit }: { onCommit: (s: string) => unknown }) => {
  api = useUndoableRemoval<string>({ getId: (s) => s, onCommit });
  return null;
};

const seen: UndoableRemoval<string>["remove"][] = [];
/** Re-renders with an inline getId, recording each remove callback. */
const Inline = ({ n }: { n: number }) => {
  const r = useUndoableRemoval<string>({ getId: (s) => s, onCommit: () => {} });
  seen.push(r.remove);
  return <span>{n}</span>;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useUndoableRemoval", () => {
  test("undo before timeout restores and never commits", () => {
    const onCommit = vi.fn();
    const view = render(<Probe onCommit={onCommit} />);
    act(() => api.remove("a"));
    expect(api.isPending("a")).toBe(true);
    act(() => api.undo("a"));
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS * 2));
    expect(api.isPending("a")).toBe(false);
    expect(onCommit).not.toHaveBeenCalled();
    view.unmount();
  });

  test("undo after timeout is a no-op and onCommit ran once", () => {
    const onCommit = vi.fn();
    const view = render(<Probe onCommit={onCommit} />);
    act(() => api.remove("a"));
    act(() => api.remove("a"));
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS));
    act(() => api.undo("a"));
    expect(onCommit.mock.calls).toEqual([["a"]]);
    expect(api.isPending("a")).toBe(false);
    view.unmount();
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  test("unmount commits pending removals", () => {
    const onCommit = vi.fn();
    const view = render(<Probe onCommit={onCommit} />);
    act(() => api.remove("b"));
    view.unmount();
    expect(onCommit.mock.calls).toEqual([["b"]]);
  });

  test("remove and undo stay stable across renders with an inline getId", () => {
    const view = render(<Inline n={1} />);
    view.rerender(<Inline n={2} />);
    expect(seen[0]).toBe(seen.at(-1));
    view.unmount();
  });

  test("stays pending until an async commit settles", async () => {
    let finish = () => {};
    const onCommit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const view = render(<Probe onCommit={onCommit} />);
    act(() => api.remove("a"));
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS));
    expect(onCommit).toHaveBeenCalledWith("a");
    expect(api.isPending("a")).toBe(true);
    await act(async () => finish());
    expect(api.isPending("a")).toBe(false);
    view.unmount();
  });

  test("pause holds the commit and resume keeps the time left", () => {
    const onCommit = vi.fn();
    const view = render(<Probe onCommit={onCommit} />);
    act(() => api.remove("a"));
    act(() => vi.advanceTimersByTime(3000));
    act(() => api.pause("a"));
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS * 2));
    expect(onCommit).not.toHaveBeenCalled();
    expect(api.isPending("a")).toBe(true);
    act(() => api.resume("a"));
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS - 3000 - 1));
    expect(onCommit).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onCommit).toHaveBeenCalledOnce();
    view.unmount();
  });

  test("undo while paused restores; unknown items ignore pause and resume", () => {
    const onCommit = vi.fn();
    const view = render(<Probe onCommit={onCommit} />);
    act(() => api.pause("x"));
    act(() => api.resume("x"));
    act(() => api.remove("a"));
    act(() => api.pause("a"));
    act(() => api.undo("a"));
    act(() => api.resume("a"));
    act(() => vi.advanceTimersByTime(UNDO_TIMEOUT_MS * 2));
    expect(onCommit).not.toHaveBeenCalled();
    expect(api.isPending("a")).toBe(false);
    view.unmount();
  });

  test("a failed commit on unmount is not an unhandled rejection", async () => {
    vi.useRealTimers();
    const seen: unknown[] = [];
    const onUnhandled = (reason: unknown) => seen.push(reason);
    process.on("unhandledRejection", onUnhandled);
    const view = render(<Probe onCommit={() => Promise.reject(new Error("down"))} />);
    act(() => api.remove("a"));
    view.unmount();
    await new Promise((r) => setTimeout(r, 20));
    process.off("unhandledRejection", onUnhandled);
    expect(seen).toEqual([]);
  });
});
