/**
 * @file popover-motion.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description PopoverMotion: grows from its trigger's edge; no scale under reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { PopoverMotion } from "@/components/shared/motion/popover-motion";
import { render, stubMedia } from "../../../_helpers/render";

const surface = (view: ReturnType<typeof render>) =>
  view.container.querySelector<HTMLElement>("[data-popover]");

describe("PopoverMotion", () => {
  test("origin sits on the trigger's edge", () => {
    stubMedia([]);
    const top = render(
      <PopoverMotion open side="top">
        menu
      </PopoverMotion>,
    );
    expect(surface(top)?.style.transformOrigin).toBe("bottom");
    top.unmount();
    const right = render(
      <PopoverMotion open side="right">
        menu
      </PopoverMotion>,
    );
    expect(surface(right)?.style.transformOrigin).toBe("left");
    right.unmount();
  });

  test("closed renders nothing", () => {
    stubMedia([]);
    const view = render(
      <PopoverMotion open={false} side="bottom">
        menu
      </PopoverMotion>,
    );
    expect(surface(view)).toBeNull();
  });

  test("reduced motion: no scale", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(
      <PopoverMotion open side="bottom">
        menu
      </PopoverMotion>,
    );
    expect(surface(view)?.dataset.scale).toBe("1");
  });
});
