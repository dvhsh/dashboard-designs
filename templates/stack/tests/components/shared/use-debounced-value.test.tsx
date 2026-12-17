/**
 * @file use-debounced-value.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests useDebouncedValue: it settles on the last value once typing stops.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { useDebouncedValue } from "@/components/shared/use-debounced-value";
import { act, render } from "../../_helpers/render";

const Probe = ({ value }: { value: string }) => <p>{useDebouncedValue(value)}</p>;

afterEach(() => vi.useRealTimers());

describe("useDebouncedValue", () => {
  test("debounces to the last value after 250 ms", () => {
    vi.useFakeTimers();
    const r = render(<Probe value="a" />);
    r.rerender(<Probe value="ab" />);
    act(() => vi.advanceTimersByTime(200));
    r.rerender(<Probe value="abc" />);
    act(() => vi.advanceTimersByTime(200));
    expect(r.container.textContent).toBe("a");
    act(() => vi.advanceTimersByTime(50));
    expect(r.container.textContent).toBe("abc");
    r.unmount();
  });
});
