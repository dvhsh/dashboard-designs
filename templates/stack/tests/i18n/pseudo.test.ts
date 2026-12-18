/**
 * @file pseudo.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The en-XA transform stretches text and leaves ICU syntax working.
 * @whererun [SERVER]
 */
import { describe, expect, it } from "vitest";
import { parse } from "@/i18n/icu";
import { pseudo } from "@/i18n/pseudo";

describe("pseudo", () => {
  it("accents, pads and brackets text but keeps arguments", () => {
    expect(pseudo("Hello {name}")).toMatch(/^\[Ĥéĺĺó~+ \{name\}\]$/);
  });

  it("keeps plural and select cases", () => {
    const out = pseudo("{count, plural, one {# row} other {# rows}}");
    const [part] = parse(out.slice(1, -1));
    expect(part).toMatchObject({ type: "plural", name: "count" });
    expect(Object.keys((part as { cases: object }).cases)).toEqual(["one", "other"]);
  });

  it("keeps a lone apostrophe and a quoted brace literal", () => {
    const text = (src: string) =>
      parse(pseudo(src))
        .map((p) => (p.type === "text" ? p.value : ""))
        .join("");
    expect(text("don't").match(/'/g)).toHaveLength(1);
    expect(text("'{'x").match(/\{/g)).toHaveLength(1);
  });
});
