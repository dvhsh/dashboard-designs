/**
 * @file menu-aim.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Menu aim: the safe triangle from the pointer to the submenu's near edge, on either side, and the delayed switch.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { createAim, inSafeTriangle } from "@/lib/ui/menu-aim";

// A submenu to the right of the pointer: x 100 to 200, y 0 to 200.
const RIGHT = { left: 100, right: 200, top: 0, bottom: 200 };
// The same submenu opened to the left (RTL): x -200 to -100.
const LEFT = { left: -200, right: -100, top: 0, bottom: 200 };

describe("inSafeTriangle", () => {
  test("a point heading toward a submenu on the right is inside", () => {
    expect(inSafeTriangle({ x: 60, y: 90 }, { x: 0, y: 100 }, RIGHT)).toBe(true);
  });

  test("a point moving away or straight down is outside", () => {
    expect(inSafeTriangle({ x: -10, y: 100 }, { x: 0, y: 100 }, RIGHT)).toBe(false);
    expect(inSafeTriangle({ x: 1, y: 160 }, { x: 0, y: 100 }, RIGHT)).toBe(false);
  });

  test("a submenu on the left uses its right edge", () => {
    expect(inSafeTriangle({ x: -60, y: 90 }, { x: 0, y: 100 }, LEFT)).toBe(true);
    expect(inSafeTriangle({ x: 60, y: 90 }, { x: 0, y: 100 }, LEFT)).toBe(false);
  });
});

describe("createAim", () => {
  afterEach(() => vi.useRealTimers());

  test("with no submenu open the switch is immediate", () => {
    const aim = createAim(() => null);
    const go = vi.fn();
    aim.enter({ x: 0, y: 0 }, go);
    expect(go).toHaveBeenCalledOnce();
  });

  test("heading for the submenu delays the switch; stopping there cancels it", () => {
    vi.useFakeTimers();
    const aim = createAim(() => RIGHT, 300);
    aim.move({ x: 0, y: 100 });
    const go = vi.fn();
    aim.enter({ x: 60, y: 90 }, go);
    expect(go).not.toHaveBeenCalled();
    aim.cancel();
    vi.advanceTimersByTime(400);
    expect(go).not.toHaveBeenCalled();
  });

  test("a delayed switch still happens if the pointer rests on the new item", () => {
    vi.useFakeTimers();
    const aim = createAim(() => RIGHT, 300);
    aim.move({ x: 0, y: 100 });
    const go = vi.fn();
    aim.enter({ x: 60, y: 90 }, go);
    vi.advanceTimersByTime(300);
    expect(go).toHaveBeenCalledOnce();
  });

  test("moving off the triangle switches at once", () => {
    const aim = createAim(() => RIGHT, 300);
    aim.move({ x: 0, y: 100 });
    const go = vi.fn();
    aim.enter({ x: 1, y: 160 }, go);
    expect(go).toHaveBeenCalledOnce();
  });
});
