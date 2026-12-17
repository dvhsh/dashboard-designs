/**
 * @file files.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Source scanning helpers shared by every architecture rule.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";

/** One broken rule, with the offending path relative to the project root. */
export type Violation = { rule: string; path: string; message: string };

const SKIP_DIRS = new Set(["node_modules", ".next", "fixtures", "coverage"]);

/**
 * Every file under a directory, skipping build, dependency and fixture folders.
 * @param dir Absolute directory.
 * @returns Absolute file paths. Empty when the directory does not exist.
 */
export function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : walk(full);
    return [full];
  });
}

/**
 * A project-relative path with forward slashes.
 * @param root Project root.
 * @param file Absolute path.
 */
export function rel(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}

/**
 * Source files under a project folder, as sorted relative paths.
 * @param root Project root.
 * @param dir Folder relative to root.
 * @param ext File name pattern.
 */
export function sourceFiles(
  root: string,
  dir = "src",
  ext: RegExp = /\.tsx?$/,
): string[] {
  return walk(path.join(root, dir))
    .filter((file) => ext.test(file) && !file.endsWith(".d.ts"))
    .map((file) => rel(root, file))
    .sort();
}

/**
 * Read a project file.
 * @param root Project root.
 * @param file Relative path.
 */
export function read(root: string, file: string): string {
  return fs.readFileSync(path.join(root, file), "utf8");
}

/**
 * Remove `//` and block comments, leaving string and template literals intact.
 * Newlines are kept so line numbers still match.
 * @param source File contents.
 */
export function stripComments(source: string): string {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const ch = source[i] as string;
    const next = source[i + 1];
    if (ch === '"' || ch === "'" || ch === "`") {
      const start = i;
      i++;
      while (i < source.length && source[i] !== ch)
        i += source[i] === "\\" ? 2 : 1;
      out += source.slice(start, i + 1);
      i++;
    } else if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i++;
    } else if (ch === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += source.slice(i, stop).replace(/[^\n]/g, "");
      i = stop;
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

const IMPORT_PATTERNS = [
  /(?:^|[\s;])import\s+(?:type\s+)?[^"'`;]*?\sfrom\s*["']([^"']+)["']/g,
  /(?:^|[\s;])export\s+(?:type\s+)?[^"'`;]*?\sfrom\s*["']([^"']+)["']/g,
  /(?:^|[\s;])import\s*["']([^"']+)["']/g,
  /\bimport\(\s*["']([^"']+)["']\s*\)/g,
];

/**
 * Module specifiers a file imports: static, side-effect, re-export and dynamic.
 * @param source File contents.
 * @returns Specifiers in source order.
 */
export function readImports(source: string): string[] {
  const code = stripComments(source);
  return IMPORT_PATTERNS.flatMap((pattern) =>
    [...code.matchAll(pattern)].map((m) => ({
      at: m.index,
      spec: m[1] as string,
    })),
  )
    .sort((a, b) => a.at - b.at)
    .map((m) => m.spec);
}
