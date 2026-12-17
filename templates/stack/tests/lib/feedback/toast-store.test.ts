/**
 * @file toast-store.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Toast store: durations by kind, newest first, the limit spares errors, dismiss closes once, every toast is announced.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { TOAST_DURATION_MS, TOAST_LIMIT } from "@/constants/feedback";
import { dismiss, getToasts, resetToasts, subscribe, toast } from "@/lib/feedback/toast-store";

const { announce } = vi.hoisted(() => ({ announce: vi.fn(() => () => {}) }));
vi.mock("@/lib/feedback/announce", () => ({ announce }));

afterEach(() => {
  resetToasts();
  announce.mockClear();
});

describe("toast", () => {
  test("errors stay until dismissed; others time out", () => {
    toast("Saved", { kind: "success" });
    toast("Broke", { kind: "error" });
    const [error, success] = getToasts();
    expect(error?.duration).toBeNull();
    expect(success?.duration).toBe(TOAST_DURATION_MS);
  });

  test("newest first, and listeners hear each change", () => {
    const listener = vi.fn();
    const off = subscribe(listener);
    toast("one");
    toast("two");
    expect(getToasts().map((t) => t.message)).toEqual(["two", "one"]);
    expect(listener).toHaveBeenCalledTimes(2);
    off();
  });

  test("past the limit the oldest non-error closes", () => {
    const onClose = vi.fn();
    toast("old", { onClose });
    toast("error", { kind: "error" });
    for (let i = 0; i < TOAST_LIMIT - 1; i++) toast(`new ${i}`);
    const messages = getToasts().map((t) => t.message);
    expect(messages).toHaveLength(TOAST_LIMIT);
    expect(messages).toContain("error");
    expect(messages).not.toContain("old");
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("errors are never dropped by the limit", () => {
    for (let i = 0; i <= TOAST_LIMIT; i++) toast(`e${i}`, { kind: "error" });
    expect(getToasts()).toHaveLength(TOAST_LIMIT + 1);
  });

  test("dismiss removes and calls onClose once", () => {
    const onClose = vi.fn();
    const id = toast("bye", { onClose });
    dismiss(id);
    dismiss(id);
    expect(getToasts()).toHaveLength(0);
    expect(onClose).toHaveBeenCalledOnce();
  });

  test("announces each toast; errors assertively", () => {
    toast("Saved");
    toast("Broke", { kind: "error" });
    expect(announce).toHaveBeenNthCalledWith(1, "Saved", { assertive: false });
    expect(announce).toHaveBeenNthCalledWith(2, "Broke", { assertive: true });
  });
});
