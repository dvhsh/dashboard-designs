/**
 * @file tilt.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tilt: active only for a fine pointer without reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { Tilt } from "@/components/shared/motion/expressive/tilt";
import { render, stubMedia } from "../../../../_helpers/render";

const active = (media: string[]) => {
  stubMedia(media);
  const view = render(<Tilt>card</Tilt>);
  const on = view.container.querySelector('[data-tilt="true"]') !== null;
  view.unmount();
  return on;
};

describe("Tilt", () => {
  test("fine pointer only, never under reduced motion", () => {
    expect(active(["(pointer: fine)"])).toBe(true);
    expect(active([])).toBe(false);
    expect(active(["(pointer: fine)", "(prefers-reduced-motion: reduce)"])).toBe(false);
  });
});
