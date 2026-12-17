/**
 * @file use-return-focus.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests useReturnFocus: closing puts focus back on the element focused before opening.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { useReturnFocus } from "@/components/shared/use-return-focus";
import { act, render } from "../../_helpers/render";

const Probe = ({ open }: { open: boolean }) => {
  useReturnFocus(open);
  return open ? <input aria-label="inside" /> : null;
};

describe("useReturnFocus", () => {
  test("returns focus to the opener on close", async () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const r = render(<Probe open={false} />);
    r.rerender(<Probe open />);
    (r.container.querySelector("input") as HTMLInputElement).focus();
    r.rerender(<Probe open={false} />);
    await act(() => new Promise((res) => setTimeout(res, 10)));
    expect(document.activeElement).toBe(opener);
    r.unmount();
  });
});
