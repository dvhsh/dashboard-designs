/**
 * @file press.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests Press activation: pointer-down presses fire once, keyboard still works, and
 *   only the primary button counts.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { Press } from "@/components/shared/motion/press";
import { act, render, stubMedia } from "../../../_helpers/render";

const pointer = (el: Element, type: string, button = 0, pointerType = "mouse") =>
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, { bubbles: true, button, pointerType, isPrimary: true }),
    );
  });

const click = (el: Element, detail: number) =>
  act(() => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));
  });

describe("Press", () => {
  test("fires once per activation", () => {
    stubMedia();
    const onClick = vi.fn();
    const r = render(
      <Press activateOn="pointerdown" onClick={onClick}>
        Go
      </Press>,
    );
    const button = r.container.querySelector("button") as HTMLButtonElement;

    pointer(button, "pointerdown");
    expect(onClick).toHaveBeenCalledTimes(1);
    pointer(button, "pointerup");
    click(button, 1);
    expect(onClick).toHaveBeenCalledTimes(1);

    click(button, 0);
    expect(onClick).toHaveBeenCalledTimes(2);

    pointer(button, "pointerdown", 2);
    expect(onClick).toHaveBeenCalledTimes(2);
    r.unmount();
  });

  test("click activation is unchanged by default", () => {
    stubMedia();
    const onClick = vi.fn();
    const r = render(<Press onClick={onClick}>Go</Press>);
    const button = r.container.querySelector("button") as HTMLButtonElement;
    pointer(button, "pointerdown");
    expect(onClick).not.toHaveBeenCalled();
    click(button, 1);
    expect(onClick).toHaveBeenCalledTimes(1);
    r.unmount();
  });

  test("touch waits for the tap, so a scroll that starts on it does nothing", () => {
    stubMedia();
    const onClick = vi.fn();
    const r = render(
      <Press activateOn="pointerdown" onClick={onClick}>
        Go
      </Press>,
    );
    const button = r.container.querySelector("button") as HTMLButtonElement;
    pointer(button, "pointerdown", 0, "touch");
    expect(onClick).not.toHaveBeenCalled();
    click(button, 1);
    expect(onClick).toHaveBeenCalledTimes(1);
    r.unmount();
  });

  test("a pointer click with no pointerdown first (screen readers) still fires", () => {
    stubMedia();
    const onClick = vi.fn();
    const r = render(
      <Press activateOn="pointerdown" onClick={onClick}>
        Go
      </Press>,
    );
    click(r.container.querySelector("button") as HTMLButtonElement, 1);
    expect(onClick).toHaveBeenCalledTimes(1);
    r.unmount();
  });
});
