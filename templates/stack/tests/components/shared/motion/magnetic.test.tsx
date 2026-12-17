/**
 * @file magnetic.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Magnetic: active only for a fine pointer without reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { Magnetic } from "@/components/shared/motion/magnetic";
import { render, stubMedia } from "../../../_helpers/render";

const active = (media: string[]) => {
  stubMedia(media);
  const view = render(<Magnetic>x</Magnetic>);
  const on = view.container.querySelector("[data-magnetic]") !== null;
  view.unmount();
  return on;
};

describe("Magnetic", () => {
  test("fine pointer only, never under reduced motion", () => {
    expect(active(["(pointer: fine)"])).toBe(true);
    expect(active([])).toBe(false);
    expect(active(["(pointer: fine)", "(prefers-reduced-motion: reduce)"])).toBe(false);
  });
});
