/**
 * @file shimmer-text.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description ShimmerText: shimmers, except under reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { ShimmerText } from "@/components/shared/motion/shimmer-text";
import { render, stubMedia } from "../../../_helpers/render";

describe("ShimmerText", () => {
  test("shimmers, except under reduced motion", () => {
    stubMedia();
    const on = render(<ShimmerText>Thinking</ShimmerText>);
    expect(on.container.querySelector(".shimmer-text")).not.toBeNull();
    on.unmount();
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const off = render(<ShimmerText>Thinking</ShimmerText>);
    expect(off.container.querySelector(".shimmer-text")).toBeNull();
    expect(off.container.textContent).toBe("Thinking");
  });
});
