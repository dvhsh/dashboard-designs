/**
 * @file carousel-depth.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description CarouselDepth: arrow keys move the index, clamped at both ends.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { CarouselDepth } from "@/components/shared/motion/expressive/carousel-depth";
import { act, render, stubMedia } from "../../../../_helpers/render";

const key = (el: Element | null, k: string) =>
  act(() => {
    el?.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
  });

describe("CarouselDepth", () => {
  test("arrows move, clamped", () => {
    stubMedia();
    const onIndexChange = vi.fn();
    const items = ["One", "Two", "Three"];
    const view = render(
      <CarouselDepth label="Plans" items={items} index={2} onIndexChange={onIndexChange} />,
    );
    const region = view.container.querySelector('[aria-roledescription="carousel"]');
    key(region, "ArrowRight");
    key(region, "ArrowLeft");
    expect(onIndexChange.mock.calls).toEqual([[1]]);
    view.rerender(
      <CarouselDepth label="Plans" items={items} index={0} onIndexChange={onIndexChange} />,
    );
    key(region, "ArrowLeft");
    key(region, "ArrowRight");
    expect(onIndexChange.mock.calls).toEqual([[1], [1]]);
  });

  test("only the current slide is reachable", () => {
    stubMedia();
    const view = render(
      <CarouselDepth
        label="Plans"
        items={["A", "B", "C"].map((s) => (
          <a key={s} href={`#${s}`}>
            {s}
          </a>
        ))}
        index={1}
        onIndexChange={() => {}}
      />,
    );
    const slides = [
      ...view.container.querySelectorAll<HTMLElement>('[aria-roledescription="slide"]'),
    ];
    expect(slides.map((s) => s.hasAttribute("inert"))).toEqual([true, false, true]);
  });
});
