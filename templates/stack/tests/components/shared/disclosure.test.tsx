/**
 * @file disclosure.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Disclosure: closed by default, open with defaultOpen, and onOpenChange follows the native toggle.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { Disclosure } from "@/components/shared/disclosure";
import { act, render } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

const details = () => document.querySelector("details") as HTMLDetailsElement;

describe("Disclosure", () => {
  test("starts closed unless defaultOpen", () => {
    render(<Disclosure summary="More">x</Disclosure>);
    expect(details().open).toBe(false);
    document.body.innerHTML = "";
    render(
      <Disclosure summary="More" defaultOpen>
        x
      </Disclosure>,
    );
    expect(details().open).toBe(true);
  });

  test("reports each toggle", () => {
    const onOpenChange = vi.fn();
    render(
      <Disclosure summary="More" onOpenChange={onOpenChange}>
        x
      </Disclosure>,
    );
    act(() => {
      details().open = true;
      details().dispatchEvent(new Event("toggle"));
    });
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});
