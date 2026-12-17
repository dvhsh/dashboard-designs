/**
 * @file architecture.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Runs the house architecture rules against this app.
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
} from "./rules/structure";

const root = process.cwd();
const allowed = parseAllowedDeps(
  fs.readFileSync(path.join(root, "docs", "dependencies.md"), "utf8"),
);

describe("architecture", () => {
  test("folder map", () => {
    expect(checkFolderMap(root)).toEqual([]);
  });

  test("no eslint or prettier config", () => {
    expect(checkForbiddenFiles(root)).toEqual([]);
  });

  test("no colocated tests", () => {
    expect(checkNoColocatedTests(root)).toEqual([]);
  });

  test("file headers", () => {
    expect(checkFileHeaders(root)).toEqual([]);
  });

  test("dependencies", () => {
    expect(checkDependencies(root, allowed)).toEqual([]);
  });
});
