/**
 * @file scroll-peek.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description ScrollPeek: fades only the edge that still has content, none when it fits,
 *   and no smooth scroll under reduced motion.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test } from "vitest";
import { ScrollPeek } from "@/components/shared/scroll-peek";
import { act, render, stubMedia } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

const setup = (scrollWidth: number, scrollLeft: number, reduce = false) => {
  stubMedia(reduce ? ["(prefers-reduced-motion: reduce)"] : []);
  render(
    <ScrollPeek label="Projects">
      <div>A</div>
      <div>B</div>
    </ScrollPeek>,
  );
  const region = document.querySelector<HTMLElement>('section[aria-label="Projects"]');
  if (!region) throw new Error("no region");
  Object.defineProperties(region, {
    scrollWidth: { value: scrollWidth, configurable: true },
    clientWidth: { value: 400, configurable: true },
    scrollLeft: { value: scrollLeft, configurable: true, writable: true },
  });
  act(() => {
    region.dispatchEvent(new Event("scroll"));
  });
  return region;
};

describe("ScrollPeek", () => {
  test("fades only the end at scroll 0 when content overflows", () => {
    const region = setup(1000, 0);
    expect(region.dataset.fadeStart).toBe("false");
    expect(region.dataset.fadeEnd).toBe("true");
  });

  test("fades only the start at the far end", () => {
    const region = setup(1000, 600);
    expect(region.dataset.fadeStart).toBe("true");
    expect(region.dataset.fadeEnd).toBe("false");
  });

  test("no fade when content fits, still focusable", () => {
    const region = setup(400, 0);
    expect(region.dataset.fadeStart).toBe("false");
    expect(region.dataset.fadeEnd).toBe("false");
    expect(region.tabIndex).toBe(0);
  });

  test("smooth scroll off under reduced motion", () => {
    expect(setup(1000, 0, false).className).toContain("scroll-smooth");
    document.body.innerHTML = "";
    expect(setup(1000, 0, true).className).not.toContain("scroll-smooth");
  });
});
