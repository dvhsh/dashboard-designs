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

const pointer = (el: Element, type: string, button = 0) =>
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, { bubbles: true, button, pointerType: "mouse", isPrimary: true }),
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
    click(button, 1);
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
});
