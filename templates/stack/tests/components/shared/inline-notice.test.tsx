/**
 * @file inline-notice.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description InlineNotice: danger cannot be dismissed, others can, and a live notice is
 *   announced (assertive for danger).
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { InlineNotice } from "@/components/shared/inline-notice";
import * as feedback from "@/lib/feedback/announce";
import { act, render, stubMedia } from "../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const dismiss = () => document.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]');

describe("InlineNotice", () => {
  test("danger ignores onDismiss", () => {
    stubMedia();
    render(<InlineNotice tone="danger" title="Card declined" onDismiss={() => {}} />);
    expect(dismiss()).toBeNull();
  });

  test("info dismiss calls onDismiss", () => {
    stubMedia();
    const onDismiss = vi.fn();
    render(<InlineNotice tone="info" title="Sync paused" onDismiss={onDismiss} />);
    const button = dismiss();
    if (!button) throw new Error("no dismiss");
    act(() => button.click());
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  test("a live notice announces its title, assertive for danger", () => {
    stubMedia();
    const spy = vi.spyOn(feedback, "announce").mockReturnValue(() => {});
    render(<InlineNotice tone="warning" title="Quota at 90%" />);
    expect(spy).not.toHaveBeenCalled();
    render(<InlineNotice tone="danger" title="Card declined" live />);
    expect(spy).toHaveBeenCalledWith("Card declined", { assertive: true });
  });
});
