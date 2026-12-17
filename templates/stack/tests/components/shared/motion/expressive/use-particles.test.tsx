/**
 * @file use-particles.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Particles: a burst renders dots, none under reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { Press } from "@/components/shared/motion/press";
import { useParticles } from "@/components/shared/motion/expressive/use-particles";
import { PARTICLE_COUNT } from "@/constants/motion";
import { act, render, stubMedia } from "../../../../_helpers/render";

const Probe = () => {
  const { burst, node } = useParticles();
  return (
    <div>
      <Press data-trigger="" onClick={(e) => burst(e.currentTarget)}>
        go
      </Press>
      {node}
    </div>
  );
};

const dots = (media: string[]) => {
  stubMedia(media);
  const view = render(<Probe />);
  act(() => (view.container.querySelector("[data-trigger]") as HTMLElement).click());
  const count = view.container.querySelectorAll("[data-particle]").length;
  view.unmount();
  return count;
};

describe("useParticles", () => {
  test("burst renders dots, none under reduced motion", () => {
    expect(dots([])).toBe(PARTICLE_COUNT);
    expect(dots(["(prefers-reduced-motion: reduce)"])).toBe(0);
  });
});
