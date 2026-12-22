/**
 * @file published.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-22
 * @description What git publishes: no planning docs, and no paths into anyone's home folder.
 * @whererun [SERVER]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { HOME_FOLDER } from "../scripts/notes";

const root = path.join(__dirname, "..");
const tracked = execFileSync("git", ["ls-files", "-z"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\0")
  .filter((f) => f && fs.existsSync(path.join(root, f)));

test("planning docs are not committed", () => {
  expect(tracked.length).toBeGreaterThan(100);
  expect(tracked.filter((f) => f.startsWith("docs/superpowers/"))).toEqual([]);
});

test("no file has a path into a home folder", () => {
  const found = tracked.flatMap((f) =>
    [...fs.readFileSync(path.join(root, f), "utf8").matchAll(HOME_FOLDER)].map(
      (m) => `${f}: ${m[0]}`,
    ),
  );
  expect(found).toEqual([]);
});
