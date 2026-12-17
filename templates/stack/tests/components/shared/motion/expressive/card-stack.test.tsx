/**
 * @file card-stack.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description CardStack: keyboard focus fans the cards out, like hover.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { CardStack } from "@/components/shared/motion/expressive/card-stack";
import { act, render, stubMedia } from "../../../../_helpers/render";

describe("CardStack", () => {
  test("focus inside fans out; focus leaving folds it", () => {
    stubMedia();
    const view = render(
      <CardStack
        cards={[
          <a key="a" href="#a">
            A
          </a>,
          <a key="b" href="#b">
            B
          </a>,
        ]}
      />,
    );
    const stack = view.container.querySelector<HTMLElement>("[data-card-stack]");
    expect(stack?.dataset.open).toBe("false");
    act(() => view.container.querySelector<HTMLElement>('a[href="#b"]')?.focus());
    expect(stack?.dataset.open).toBe("true");
    act(() => (document.activeElement as HTMLElement).blur());
    expect(stack?.dataset.open).toBe("false");
  });
});
