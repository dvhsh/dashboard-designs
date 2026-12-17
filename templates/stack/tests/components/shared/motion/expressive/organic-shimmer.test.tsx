/**
 * @file organic-shimmer.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description OrganicShimmer: the moving layer is off under reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { OrganicShimmer } from "@/components/shared/motion/expressive/organic-shimmer";
import { render, stubMedia } from "../../../../_helpers/render";

const layers = (media: string[]) => {
  stubMedia(media);
  const view = render(<OrganicShimmer>hi</OrganicShimmer>);
  const count = view.container.querySelectorAll("[data-shimmer-layer]").length;
  view.unmount();
  return count;
};

describe("OrganicShimmer", () => {
  test("moves, except under reduced motion", () => {
    expect(layers([])).toBe(1);
    expect(layers(["(prefers-reduced-motion: reduce)"])).toBe(0);
  });
});
