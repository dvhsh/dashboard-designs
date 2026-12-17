/**
 * @file files.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests source scanning helpers.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  readImports,
  stripComments,
} from "../../templates/stack/tests/architecture/rules/files";

describe("files helpers", () => {
  test("readImports finds static, re-export and dynamic imports", () => {
    const src = `import a from "@/lib/a";\nexport { b } from "./b";\nconst c = await import("../c");\nimport type { D } from "d";`;
    expect(readImports(src)).toEqual(["@/lib/a", "./b", "../c", "d"]);
  });

  test("stripComments handles apostrophes and URLs in JSX text", () => {
    const out = stripComments(
      `const A = () => <p>Don't go to http://x</p>; // gone\nconst B = 1;`,
    );
    expect(out).toContain("const B");
    expect(out).toContain("http://x");
    expect(out).not.toContain("gone");
  });

  test("stripComments follows nested JSX, fragments, expressions and generics", () => {
    const src = [
      "const List = <T,>(items: T[]) => items; // c1",
      "const A = () => (",
      "  <>",
      '    <ul className="x">{items.map((i) => <li key={i}>It\'s {i}</li>)}</ul>',
      "    <p>Won't /* not a comment */</p>",
      "  </>",
      "); /* c2 */",
      "const ok = a < b && c > d; // c3",
    ].join("\n");
    const out = stripComments(src);
    expect(out).not.toMatch(/c1|c2|c3/);
    expect(out).toContain("/* not a comment */");
    expect(out).toContain("const ok = a < b && c > d;");
    expect(out.split("\n")).toHaveLength(8);
  });

  test("stripComments keeps strings containing //", () => {
    const out = stripComments(
      `const u = "http://x"; // c\n/* block */ const v = 1;`,
    );
    expect(out).toContain('"http://x"');
    expect(out).not.toContain("// c");
    expect(out).not.toContain("block");
  });
});
