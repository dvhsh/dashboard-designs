/**
 * @file routing.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which locales a build serves: English always first, en-XA only outside production.
 * @whererun [SERVER]
 */
import { describe, expect, it } from "vitest";
import { enabledLocales } from "@/i18n/routing";

describe("enabledLocales", () => {
  it("puts English first and drops duplicates", () => {
    expect(enabledLocales("de", "production")).toEqual(["en", "de"]);
    expect(enabledLocales("en,en-XA,de,de", "production")).toEqual(["en", "de"]);
  });

  it("adds en-XA outside production only", () => {
    expect(enabledLocales("en", "development")).toEqual(["en", "en-XA"]);
    expect(enabledLocales("", "test")).toEqual(["en", "en-XA"]);
  });

  it("ignores blanks and spaces in the list", () => {
    expect(enabledLocales(" de , ,fr ", "production")).toEqual(["en", "de", "fr"]);
  });
});
