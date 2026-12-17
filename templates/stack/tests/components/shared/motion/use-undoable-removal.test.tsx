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
const Probe = ({ onCommit }: { onCommit: (s: string) => void }) => {
  api = useUndoableRemoval<string>({ getId: (s) => s, onCommit });
  return null;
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
});
