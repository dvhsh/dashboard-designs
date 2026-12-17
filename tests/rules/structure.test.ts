/**
 * @file rules.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Tests the template architecture rules against fixture apps.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  checkDependencies,
  checkFileHeaders,
  checkFolderMap,
  checkForbiddenFiles,
  checkNoColocatedTests,
  parseAllowedDeps,
} from "../../templates/stack/tests/architecture/rules/structure";

const fx = (n: string) => path.join(__dirname, "..", "fixtures", n);

describe("architecture rules", () => {
  test("good app passes all rules", () => {
    expect(checkFolderMap(fx("good"))).toEqual([]);
    expect(checkNoColocatedTests(fx("good"))).toEqual([]);
    expect(checkFileHeaders(fx("good"))).toEqual([]);
    expect(checkDependencies(fx("good"), ["next", "vitest"])).toEqual([]);
  });

  test("flags extra top-level src entry", () => {
    expect(checkFolderMap(fx("extra-top-level")).map((v) => v.path)).toEqual([
      "src/styles",
    ]);
  });

  test("flags colocated test", () => {
    expect(checkNoColocatedTests(fx("colocated-test"))[0]?.path).toBe(
      "src/lib/env.test.ts",
    );
  });

  test("flags missing header", () => {
    expect(checkFileHeaders(fx("missing-header"))[0]?.rule).toBe("file-header");
  });

  test("rejects bad whererun", () => {
    expect(checkFileHeaders(fx("bad-whererun"))[0]?.message).toMatch(
      /@whererun/,
    );
  });

  test("flags eslint and prettier config files", () => {
    expect(checkFolderMap(fx("good"))).toEqual([]);
    expect(checkForbiddenFiles(fx("good"))).toEqual([]);
    expect(
      checkForbiddenFiles(fx("forbidden-config")).map((v) => v.path),
    ).toEqual([".prettierrc", "eslint.config.mjs"]);
  });

  test("says header is misplaced when a directive comes first", () => {
    expect(checkFileHeaders(fx("directive-first"))[0]?.message).toMatch(
      /before "use client"/,
    );
  });

  test("rejects unrendered or malformed @created", () => {
    expect(checkFileHeaders(fx("bad-created"))[0]?.message).toMatch(
      /@created must be YYYY-MM-DD/,
    );
  });

  test("flags unlisted dependency", () => {
    expect(
      checkDependencies(fx("unlisted-dep"), ["next"]).map((v) => v.path),
    ).toEqual(["lodash"]);
  });

  test("parses allowed deps table", () => {
    expect(
      parseAllowedDeps(
        "| Package | Kind |\n|---|---|\n| `next` | runtime | x |\n| `zod` | runtime | y |",
      ),
    ).toEqual(["next", "zod"]);
  });

  test("reference dependency list parses", () => {
    const md = fs.readFileSync(
      path.join(__dirname, "..", "..", "references", "dependencies.md"),
      "utf8",
    );
    expect(parseAllowedDeps(md)).toContain("motion");
  });
});
