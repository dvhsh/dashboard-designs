/**
 * @file confetti.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description useConfetti: a burst renders its pieces; none under reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { useConfetti } from "@/components/shared/motion/expressive/confetti";
import { Press } from "@/components/shared/motion/press";
import { CONFETTI_COUNT } from "@/constants/motion";
import { act, render, stubMedia } from "../../../../_helpers/render";

const Probe = () => {
  const { burst, node } = useConfetti();
  return (
    <div>
      <Press data-trigger="" onClick={(e) => burst(e.currentTarget)}>
        go
      </Press>
      {node}
    </div>
  );
};

const pieces = (media: string[]) => {
  stubMedia(media);
  const view = render(<Probe />);
  act(() => (view.container.querySelector("[data-trigger]") as HTMLElement).click());
  const count = view.container.querySelectorAll("[data-confetti]").length;
  view.unmount();
  return count;
};

describe("useConfetti", () => {
  test("burst renders pieces, none under reduced motion", () => {
    expect(pieces([])).toBe(CONFETTI_COUNT);
    expect(pieces(["(prefers-reduced-motion: reduce)"])).toBe(0);
  });
});
