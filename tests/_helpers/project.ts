/**
 * @file project.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-16
 * @description Builds throwaway project folders for rule tests.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Write files into a fresh temp folder.
 * @param files Relative path to contents.
 * @returns The folder's absolute path.
 */
export function project(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rules-"));
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  return root;
}
