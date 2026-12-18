/**
 * @file from-request.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Where no [locale] segment exists (a server action, an auth callback), the locale
 *   comes from the page the request was sent from, then the cookie.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";

let sent: Record<string, string> = {};
vi.mock("next/headers", () => ({
  headers: async () => new Headers(sent),
  cookies: async () => ({
    get: (name: string) =>
      name === "NEXT_LOCALE" && sent.cookie ? { value: sent.cookie } : undefined,
  }),
}));

/** Load fresh, with German served. */
const load = async () => {
  vi.resetModules();
  vi.stubEnv("I18N_LOCALES", "en,de");
  return (await import("@/i18n/from-request")).localeFromRequest;
};

afterEach(() => {
  sent = {};
  vi.unstubAllEnvs();
});

describe("localeFromRequest", () => {
  test("a request sent from a German page is German, with no cookie", async () => {
    sent = { referer: "http://localhost:3000/de/sign-in?next=%2Frecords" };
    expect(await (await load())()).toBe("de");
  });

  test("an English page is English even when the cookie says German", async () => {
    sent = { referer: "http://localhost:3000/sign-in", cookie: "de" };
    expect(await (await load())()).toBe("en");
  });

  test("no page to go by: the cookie, then nothing", async () => {
    sent = { cookie: "de" };
    expect(await (await load())()).toBe("de");
    sent = {};
    expect(await (await load())()).toBeUndefined();
  });
});
