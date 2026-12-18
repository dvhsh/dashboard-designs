/**
 * @file messages.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A half-done translation still renders: missing keys and files fall back to English.
 * @whererun [SERVER]
 */
import { describe, expect, it } from "vitest";
import { loadMessages, type Tree } from "@/i18n/messages";

const files: Record<string, Tree> = {
  "en/common": { a: { b: "Bee", c: "See" }, save: "Save" },
  "de/common": { a: { c: "Zeh" } },
};

const read = async (locale: string, ns: string) => (files[`${locale}/${ns}`] ?? {}) as Tree;

describe("loadMessages", () => {
  it("lays a partial translation over English", async () => {
    const m = await loadMessages("de", read);
    expect(m.common).toEqual({ a: { b: "Bee", c: "Zeh" }, save: "Save" });
  });

  it("gives English for a namespace the locale lacks", async () => {
    const m = await loadMessages(
      "de",
      async (l): Promise<Tree> => (l === "en" ? { home: "Home" } : {}),
    );
    expect(m.common).toEqual({ home: "Home" });
  });

  it("generates en-XA from English", async () => {
    const m = await loadMessages("en-XA", read);
    expect(m.common.save).toMatch(/^\[Šáṽé~+\]$/);
  });
});
