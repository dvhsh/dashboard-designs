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

  test("stripComments keeps strings containing //", () => {
    const out = stripComments(
      `const u = "http://x"; // c\n/* block */ const v = 1;`,
    );
    expect(out).toContain('"http://x"');
    expect(out).not.toContain("// c");
    expect(out).not.toContain("block");
  });
});
