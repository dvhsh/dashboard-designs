/**
 * @file consent.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The consent cookie round-trips, and anything missing or garbled counts as no consent.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { consentValue, mayMeasure, parseConsent } from "@/lib/legal/consent";

test("round-trips", () => {
  expect(parseConsent(consentValue({ analytics: true }))).toEqual({ analytics: true });
  expect(parseConsent(consentValue({ analytics: false }))).toEqual({ analytics: false });
});

test.each([undefined, "", "garbage", "v1.analytics=maybe", "%"])("%s is no consent yet", (raw) => {
  expect(parseConsent(raw)).toBeNull();
});

test("analytics run without legal mode, and with it only after consent", () => {
  expect(mayMeasure(false, "")).toBe(true);
  expect(mayMeasure(true, "")).toBe(false);
  expect(
    mayMeasure(true, `a=1; consent=${encodeURIComponent(consentValue({ analytics: false }))}`),
  ).toBe(false);
  expect(
    mayMeasure(true, `consent=${encodeURIComponent(consentValue({ analytics: true }))}; b=2`),
  ).toBe(true);
});
