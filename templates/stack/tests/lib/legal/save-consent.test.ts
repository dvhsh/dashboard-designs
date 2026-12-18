/**
 * @file save-consent.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A saved choice is a year-long, Lax cookie (Secure on https) that the page reads back, and the page is told at once.
 * @whererun [SERVER]
 */

import { afterEach, expect, test, vi } from "vitest";
import { readConsent } from "@/lib/legal/consent";
import { CONSENT_EVENT, saveConsent } from "@/lib/legal/save-consent";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("a Lax cookie, Secure on https, read back, and the page told", () => {
  const doc = { cookie: "" };
  const dispatchEvent = vi.fn();
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", { location: { protocol: "https:" }, dispatchEvent });
  saveConsent({ analytics: true });
  expect(doc.cookie).toMatch(/; Max-Age=31536000; Path=\/; SameSite=Lax; Secure$/);
  expect(readConsent(doc.cookie.split(";")[0])).toEqual({ analytics: true });
  expect(dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: CONSENT_EVENT }));
});

test("not Secure on plain http (local development)", () => {
  const doc = { cookie: "" };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", { location: { protocol: "http:" }, dispatchEvent: vi.fn() });
  saveConsent({ analytics: false });
  expect(doc.cookie).not.toContain("Secure");
});
