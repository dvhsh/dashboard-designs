/**
 * @file announcer-region.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The announcer: delayed writes, forced repeats, clear keeps a newer message, assertive goes to the alert region.
 * @whererun [SERVER]
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { AnnouncerRegion } from "@/components/shared/announcer-region";
import { ANNOUNCE_DELAY_MS } from "@/constants/feedback";
import { ANNOUNCER_ALERT_ID, ANNOUNCER_REGION_ID, announce } from "@/lib/feedback/announce";
import { act, render } from "../../_helpers/render";

const polite = () => document.getElementById(ANNOUNCER_REGION_ID)?.textContent;
const alertText = () => document.getElementById(ANNOUNCER_ALERT_ID)?.textContent;
const tick = (ms = ANNOUNCE_DELAY_MS) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("announce", () => {
  test("writes after the delay", () => {
    render(<AnnouncerRegion />);
    announce("Saved");
    expect(polite()).toBe("");
    tick();
    expect(polite()).toBe("Saved");
  });

  test("the same message twice still changes the region", () => {
    render(<AnnouncerRegion />);
    announce("Saved");
    tick();
    const first = polite();
    announce("Saved");
    tick();
    expect(polite()).not.toBe(first);
    expect(polite()?.trim()).toBe("Saved");
  });

  test("clear empties its own message but keeps a newer one", () => {
    render(<AnnouncerRegion />);
    const clearOld = announce("Old");
    tick();
    clearOld();
    expect(polite()).toBe("");
    const clearA = announce("A");
    tick();
    announce("B");
    tick();
    clearA();
    expect(polite()).toBe("B");
  });

  test("assertive writes to the alert region", () => {
    render(<AnnouncerRegion />);
    announce("Failed", { assertive: true });
    tick();
    expect(alertText()).toBe("Failed");
    expect(polite()).toBe("");
  });

  test("without a mounted region it does nothing", () => {
    const clear = announce("Saved");
    tick();
    expect(() => clear()).not.toThrow();
  });

  test("two messages inside the delay are both read", () => {
    render(<AnnouncerRegion />);
    announce("Invoice 1 deleted");
    announce("Restored Invoice 1");
    tick();
    expect(polite()).toBe("Invoice 1 deleted Restored Invoice 1");
  });
});
