/**
 * @file input-clear.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description InputClear: clearing is immediate; only the dissolve is animated.
 * @whererun [SERVER]
 */

import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { InputClear } from "@/components/shared/motion/input-clear";
import { act, render, stubMedia } from "../../../_helpers/render";

const Harness = ({ onClear }: { onClear: () => void }) => {
  const [value, setValue] = useState("query");
  return (
    <InputClear
      label="Filter"
      value={value}
      onChange={setValue}
      onClear={() => {
        onClear();
        setValue("");
      }}
    />
  );
};

describe("InputClear", () => {
  test("clear empties the field at once and calls onClear", () => {
    stubMedia();
    const onClear = vi.fn();
    const view = render(<Harness onClear={onClear} />);
    const clear = view.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Clear Filter"]',
    );
    act(() => clear?.click());
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(view.container.querySelector<HTMLInputElement>("input")?.value).toBe("");
    expect(document.activeElement).toBe(view.container.querySelector("input"));
  });
});
