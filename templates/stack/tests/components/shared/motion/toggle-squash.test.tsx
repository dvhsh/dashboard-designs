/**
 * @file toggle-squash.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description ToggleSquash: a switch that toggles on click and Space and reports its state.
 * @whererun [SERVER]
 */

import { useState } from "react";
import { describe, expect, test } from "vitest";
import { ToggleSquash } from "@/components/shared/motion/toggle-squash";
import { act, render, stubMedia } from "../../../_helpers/render";

const Harness = () => {
  const [on, setOn] = useState(false);
  return <ToggleSquash checked={on} onCheckedChange={setOn} label="Alerts" />;
};

describe("ToggleSquash", () => {
  test("click toggles, aria-checked follows", () => {
    stubMedia();
    const view = render(<Harness />);
    const sw = view.container.querySelector<HTMLButtonElement>('[role="switch"]');
    expect(sw?.getAttribute("aria-checked")).toBe("false");
    act(() => sw?.click());
    expect(sw?.getAttribute("aria-checked")).toBe("true");
    expect(sw?.getAttribute("aria-label")).toBe("Alerts");
  });
});
