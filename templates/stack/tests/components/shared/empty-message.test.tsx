/**
 * @file empty-message.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description EmptyMessage kinds: no-matches clears, error retries.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { EmptyMessage } from "@/components/shared/empty-message";
import { act, render, stubMedia } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

const click = (text: string) => {
  const button = [...document.querySelectorAll("button")].find((b) => b.textContent === text);
  if (!button) throw new Error(`no ${text}`);
  act(() => button.click());
};

describe("EmptyMessage", () => {
  test("no-matches Clear filters calls onClear", () => {
    stubMedia();
    const onClear = vi.fn();
    render(<EmptyMessage kind="no-matches" title="No matches" onClear={onClear} />);
    click("Clear filters");
    expect(onClear).toHaveBeenCalledOnce();
  });

  test("a way out on a kind that ignores it does not compile", () => {
    // @ts-expect-error: none drops action, so passing one is a mistake
    const a = <EmptyMessage title="x" action={<b />} />;
    // @ts-expect-error: first-run takes action, not onClear
    const b = <EmptyMessage kind="first-run" title="x" action={<b />} onClear={() => {}} />;
    expect([a, b]).toHaveLength(2);
  });

  test("error Try again calls onRetry", () => {
    stubMedia();
    const onRetry = vi.fn();
    render(<EmptyMessage kind="error" title="Could not load" onRetry={onRetry} />);
    click("Try again");
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
