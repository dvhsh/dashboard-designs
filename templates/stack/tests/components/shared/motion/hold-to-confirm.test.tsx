/**
 * @file hold-to-confirm.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Hold to confirm: fires once after HOLD_TO_CONFIRM_MS held; releasing or leaving earlier cancels; Space works like a press.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { HoldToConfirm } from "@/components/shared/motion/hold-to-confirm";
import { HOLD_TO_CONFIRM_MS } from "@/constants/motion";
import { act, render, stubMedia } from "../../../_helpers/render";

const fire = (el: Element, type: string, init: KeyboardEventInit = {}) =>
  act(() => {
    el.dispatchEvent(
      type.startsWith("key")
        ? new KeyboardEvent(type, { bubbles: true, ...init })
        : new MouseEvent(type, { bubbles: true, button: 0 }),
    );
  });

const setup = () => {
  stubMedia();
  const onConfirm = vi.fn();
  const view = render(<HoldToConfirm onConfirm={onConfirm}>Delete</HoldToConfirm>);
  return { onConfirm, button: view.container.querySelector("button") as HTMLButtonElement, view };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("HoldToConfirm", () => {
  test("fires at 1000 ms once", () => {
    const { onConfirm, button } = setup();
    fire(button, "pointerdown");
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS));
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS));
    fire(button, "pointerup");
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test("release at 999 ms does not fire", () => {
    const { onConfirm, button } = setup();
    fire(button, "pointerdown");
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS - 1));
    fire(button, "pointerup");
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("pointer leave cancels", () => {
    const { onConfirm, button } = setup();
    fire(button, "pointerdown");
    fire(button, "pointerout");
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test("Space hold fires; key repeat does not restart", () => {
    const { onConfirm, button } = setup();
    fire(button, "keydown", { key: " " });
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS / 2));
    fire(button, "keydown", { key: " ", repeat: true });
    act(() => vi.advanceTimersByTime(HOLD_TO_CONFIRM_MS / 2));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
