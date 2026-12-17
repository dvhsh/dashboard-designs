/**
 * @file floating-toolbar.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Floating toolbar: present only while something is selected.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { FloatingToolbar } from "@/components/shared/motion/floating-toolbar";
import { render, stubMedia } from "../../../_helpers/render";

describe("FloatingToolbar", () => {
  test("hidden at 0, shown with a selection", () => {
    stubMedia();
    const view = render(<FloatingToolbar count={0}>x</FloatingToolbar>);
    expect(view.container.querySelector('[role="toolbar"]')).toBeNull();
    view.rerender(<FloatingToolbar count={2}>x</FloatingToolbar>);
    expect(view.container.querySelector('[role="toolbar"]')?.textContent).toContain("2 selected");
    view.unmount();
  });
});
