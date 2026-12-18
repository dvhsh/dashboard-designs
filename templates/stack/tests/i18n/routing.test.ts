/**
 * @file routing.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which locales a build serves: English always first, en-XA only outside production.
 * @whererun [SERVER]
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { dirOf, enabledLocales } from "@/i18n/routing";

describe("enabledLocales", () => {
  it("puts English first and drops duplicates", () => {
    expect(enabledLocales("de", "production")).toEqual(["en", "de"]);
    expect(enabledLocales("en,en-XA,de,de", "production")).toEqual(["en", "de"]);
  });

  it("adds en-XA outside production only", () => {
    expect(enabledLocales("en", "development")).toEqual(["en", "en-XA"]);
    expect(enabledLocales("", "test")).toEqual(["en", "en-XA"]);
  });

  it("adds en-XA to a production build only when the bench asks for it", () => {
    expect(enabledLocales("en", "production", "bench")).toEqual(["en", "en-XA"]);
    // A guessed "true" in a real deploy's env does nothing.
    expect(enabledLocales("en", "production", "true")).toEqual(["en"]);
  });

  it("ignores blanks and spaces in the list", () => {
    expect(enabledLocales(" de , ,fr ", "production")).toEqual(["en", "de", "fr"]);
  });
});

/**
 * Load routing fresh with German on.
 * @returns the module, built for `en,de` in production
 */
const withGerman = async () => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("I18N_LOCALES", "en,de");
  return import("@/i18n/routing");
};

describe("stripLocale and localePath", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("splits a served prefix off, and treats anything else as English", async () => {
    const { stripLocale } = await withGerman();
    expect(stripLocale("/de/records")).toEqual({ locale: "de", path: "/records" });
    expect(stripLocale("/de")).toEqual({ locale: "de", path: "/" });
    expect(stripLocale("/fr/records")).toEqual({ locale: "en", path: "/fr/records" });
    expect(stripLocale("/en-XA/records")).toEqual({ locale: "en", path: "/en-XA/records" });
  });

  it("leaves English unprefixed", async () => {
    const { localePath } = await withGerman();
    expect(localePath("en", "/sign-in")).toBe("/sign-in");
    expect(localePath("de", "/sign-in")).toBe("/de/sign-in");
    expect(localePath("de", "/")).toBe("/de");
  });
});

describe("dirOf", () => {
  it("is rtl for right-to-left languages only", () => {
    expect(dirOf("ar-EG")).toBe("rtl");
    expect(dirOf("he")).toBe("rtl");
    expect(dirOf("de")).toBe("ltr");
  });
});
