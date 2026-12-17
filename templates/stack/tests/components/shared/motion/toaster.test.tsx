/**
 * @file toaster.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Toaster: auto-closes, pauses while hovered, focused or hidden, runs actions, closes on its button or Escape and gives focus back.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Toaster } from "@/components/shared/motion/toaster";
import { TOAST_DURATION_MS } from "@/constants/feedback";
import { getToasts, resetToasts, toast } from "@/lib/feedback/toast-store";
import { act, render, stubMedia } from "../../../_helpers/render";

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const list = () => document.querySelector("ol") as HTMLOListElement;
const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (b) => (b.getAttribute("aria-label") ?? b.textContent) === name,
  ) as HTMLButtonElement;
const fire = (el: Element, type: string, init: Record<string, unknown> = {}) =>
  act(() => {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
  });
const setHidden = (hidden: boolean) => {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

let view: ReturnType<typeof render>;

beforeEach(() => {
  vi.useFakeTimers();
  stubMedia(["reduce"]);
  view = render(<Toaster />);
});
afterEach(() => {
  view.unmount();
  act(() => resetToasts());
  setHidden(false);
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("Toaster", () => {
  test("shows a toast and closes it after its duration", () => {
    act(() => {
      toast("Saved");
    });
    expect(list().textContent).toContain("Saved");
    wait(TOAST_DURATION_MS - 1);
    expect(getToasts()).toHaveLength(1);
    wait(1);
    expect(getToasts()).toHaveLength(0);
  });

  test("hover pauses the timer and keeps the time left", () => {
    act(() => {
      toast("Saved");
    });
    wait(3000);
    fire(list(), "mouseover");
    wait(10_000);
    expect(getToasts()).toHaveLength(1);
    fire(list(), "mouseout", { relatedTarget: null });
    wait(1999);
    expect(getToasts()).toHaveLength(1);
    wait(1);
    expect(getToasts()).toHaveLength(0);
  });

  test("focus inside pauses; onPause and onResume run", () => {
    const onPause = vi.fn();
    const onResume = vi.fn();
    act(() => {
      toast("Saved", { onPause, onResume });
    });
    act(() => button("Dismiss").focus());
    wait(10_000);
    expect(getToasts()).toHaveLength(1);
    expect(onPause).toHaveBeenCalledOnce();
    act(() => button("Dismiss").blur());
    expect(onResume).toHaveBeenCalledOnce();
  });

  test("the stack expands on focus and on hover", () => {
    act(() => {
      toast("One");
      toast("Two");
    });
    expect(list().dataset.expanded).toBe("false");
    act(() => button("Dismiss").focus());
    expect(list().dataset.expanded).toBe("true");
    act(() => button("Dismiss").blur());
    expect(list().dataset.expanded).toBe("false");
    fire(list(), "mouseover");
    expect(list().dataset.expanded).toBe("true");
  });

  test("a hidden tab pauses", () => {
    act(() => {
      toast("Saved");
    });
    setHidden(true);
    wait(10_000);
    expect(getToasts()).toHaveLength(1);
    setHidden(false);
    wait(TOAST_DURATION_MS);
    expect(getToasts()).toHaveLength(0);
  });

  test("the action runs and closes the toast", () => {
    const run = vi.fn();
    act(() => {
      toast("Deleted", { action: { label: "Undo", run } });
    });
    act(() => button("Undo").click());
    expect(run).toHaveBeenCalledOnce();
    expect(getToasts()).toHaveLength(0);
  });

  test("the close button dismisses", () => {
    act(() => {
      toast("Broke", { kind: "error" });
    });
    act(() => button("Dismiss").click());
    expect(getToasts()).toHaveLength(0);
  });

  test("Escape closes the focused toast and returns focus", () => {
    const outside = document.createElement("input");
    document.body.append(outside);
    outside.focus();
    act(() => {
      toast("Broke", { kind: "error" });
    });
    act(() => button("Dismiss").focus());
    act(() => {
      button("Dismiss").dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(getToasts()).toHaveLength(0);
    expect(document.activeElement).toBe(outside);
  });

  test("pressing a button in one toast does not leave the others paused", () => {
    act(() => {
      toast("A", { action: { label: "Undo", run: () => {} } });
    });
    act(() => {
      toast("B");
    });
    fire(list(), "mouseover");
    const undo = button("Undo");
    act(() => undo.focus());
    act(() => undo.click());
    wait(TOAST_DURATION_MS);
    expect(getToasts()).toHaveLength(0);
  });

  test("Escape falls back to main when the opener is gone", () => {
    const main = document.createElement("main");
    const opener = document.createElement("button");
    main.append(opener);
    document.body.append(main);
    opener.focus();
    act(() => {
      toast("Broke", { kind: "error" });
    });
    act(() => button("Dismiss").focus());
    opener.remove();
    act(() => {
      button("Dismiss").dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(document.activeElement).toBe(main);
  });
});
