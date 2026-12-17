/**
 * @file progress-button.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description ProgressButton: runs once per press, ignores presses while busy, goes back to
 *   idle after done or a failure.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { ProgressButton } from "@/components/shared/motion/progress-button";
import { act, render, stubMedia } from "../../../_helpers/render";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

const button = () => document.querySelector<HTMLButtonElement>("button");
const state = () => button()?.dataset.state;

describe("ProgressButton", () => {
  test("a double press runs once", async () => {
    stubMedia();
    let finish = () => {};
    const onRun = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    render(<ProgressButton onRun={onRun} label="Save" doneLabel="Saved" />);
    act(() => button()?.click());
    act(() => button()?.click());
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(state()).toBe("running");
    await act(async () => finish());
    expect(state()).toBe("done");
    act(() => button()?.click());
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  test("done goes back to idle after 1.5 s", async () => {
    vi.useFakeTimers();
    stubMedia();
    render(<ProgressButton onRun={async () => {}} label="Save" doneLabel="Saved" />);
    await act(async () => button()?.click());
    expect(state()).toBe("done");
    act(() => vi.advanceTimersByTime(1500));
    expect(state()).toBe("idle");
  });

  test("a failure goes back to idle", async () => {
    stubMedia();
    const onError = vi.fn();
    render(
      <ProgressButton
        onRun={() => Promise.reject(new Error("no"))}
        onError={onError}
        label="Save"
        doneLabel="Saved"
      />,
    );
    await act(async () => button()?.click());
    expect(state()).toBe("idle");
    expect(onError).toHaveBeenCalledWith(new Error("no"));
  });
});
