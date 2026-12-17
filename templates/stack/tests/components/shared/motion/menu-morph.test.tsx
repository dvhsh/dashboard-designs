/**
 * @file menu-morph.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description MenuMorph: one surface whose content swaps to the named panel.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { MenuMorph } from "@/components/shared/motion/menu-morph";
import { render, stubMedia } from "../../../_helpers/render";

const panels = { main: <p>Main panel</p>, more: <p>More panel</p> };

describe("MenuMorph", () => {
  test("shows the named panel, and swaps when it changes", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(<MenuMorph panel="main" panels={panels} />);
    expect(view.container.textContent).toContain("Main panel");
    view.rerender(<MenuMorph panel="more" panels={panels} />);
    expect(view.container.textContent).toContain("More panel");
    expect(view.container.querySelectorAll("[data-menu-surface]")).toHaveLength(1);
  });
});
