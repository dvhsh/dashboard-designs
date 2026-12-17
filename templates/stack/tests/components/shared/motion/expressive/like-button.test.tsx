/**
 * @file like-button.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description LikeButton: each press toggles once, also when pressed twice quickly.
 * @whererun [SERVER]
 */

import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { LikeButton } from "@/components/shared/motion/expressive/like-button";
import { act, render, stubMedia } from "../../../../_helpers/render";

const Harness = ({ spy }: { spy: (liked: boolean) => void }) => {
  const [liked, setLiked] = useState(false);
  return (
    <LikeButton
      liked={liked}
      label="Like"
      onLikedChange={(next) => {
        spy(next);
        setLiked(next);
      }}
    />
  );
};

describe("LikeButton", () => {
  test("a double press toggles on then off", () => {
    stubMedia();
    const spy = vi.fn();
    const view = render(<Harness spy={spy} />);
    const button = view.container.querySelector("button") as HTMLButtonElement;
    act(() => button.click());
    act(() => button.click());
    expect(spy.mock.calls).toEqual([[true], [false]]);
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  test("two hearts on one page do not share an id", () => {
    stubMedia();
    const view = render(
      <>
        <LikeButton liked={false} onLikedChange={() => {}} label="Like A" />
        <LikeButton liked={false} onLikedChange={() => {}} label="Like B" />
      </>,
    );
    const ids = [...view.container.querySelectorAll("clipPath")].map((c) => c.id);
    expect(new Set(ids).size).toBe(2);
  });
});
