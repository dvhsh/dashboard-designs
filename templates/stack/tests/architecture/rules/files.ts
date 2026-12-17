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
export const walk = (dir: string): string[] => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : walk(full);
    return [full];
  });
};

/**
 * A project-relative path with forward slashes.
 * @param root Project root.
 * @param file Absolute path.
 */
export const rel = (root: string, file: string): string => {
  return path.relative(root, file).split(path.sep).join("/");
};

/**
 * Source files under a project folder, as sorted relative paths.
 * @param root Project root.
 * @param dir Folder relative to root.
 * @param ext File name pattern.
 */
export const sourceFiles = (root: string, dir = "src", ext: RegExp = /\.tsx?$/): string[] => {
  return walk(path.join(root, dir))
    .filter((file) => ext.test(file) && !file.endsWith(".d.ts"))
    .map((file) => rel(root, file))
    .sort();
};

/**
 * Read a project file.
 * @param root Project root.
 * @param file Relative path.
 */
export const read = (root: string, file: string): string => {
  return fs.readFileSync(path.join(root, file), "utf8");
};

/** Scanner state: plain code (with its own brace depth), inside a JSX tag, or JSX text. */
type Mode = { kind: "code"; depth: number } | { kind: "tag" } | { kind: "text" };

/** Characters after which `<` starts JSX rather than a comparison. */
const JSX_AFTER = new Set(["(", ",", "=", ":", "?", "&", "|", "{", "[", ";", ">", "}", "\n", ""]);

/** Whether the `<` at `i` opens a JSX element (not a comparison or a generic like `<T,>`). */
const opensJsx = (source: string, i: number): boolean => {
  if (!/^<(?:[A-Za-z]|>)/.test(source.slice(i, i + 2))) return false;
  if (/^<[A-Za-z][\w.]*\s*(?:,|extends\b)/.test(source.slice(i, i + 40))) return false;
  const before = source.slice(0, i).trimEnd();
  return JSX_AFTER.has(before.at(-1) ?? "") || /\breturn$/.test(before);
};

/** Index just past the string or template literal starting at `i`. */
const skipString = (source: string, i: number): number => {
  const quote = source[i];
  let j = i + 1;
  while (j < source.length && source[j] !== quote) j += source[j] === "\\" ? 2 : 1;
  return j + 1;
};

/**
 * Remove `//` and block comments, leaving string, template and JSX text intact.
 * JSX-aware: an apostrophe or `//` inside JSX text is text, not a string or comment.
 * Newlines are kept so line numbers still match.
 * @param source File contents.
 * @param blankText Replace JSX text with spaces too, so prose never reads as code or strings.
 */
export const stripComments = (source: string, blankText = false): string => {
  const stack: Mode[] = [{ kind: "code", depth: 0 }];
  let out = "";
  let i = 0;
  while (i < source.length) {
    const mode = stack.at(-1) as Mode;
    const ch = source[i] as string;
    const next = source[i + 1];

    if (mode.kind === "text") {
      if (ch === "{") stack.push({ kind: "code", depth: 0 });
      else if (ch === "<" && next === "/") {
        const end = source.indexOf(">", i);
        const stop = end === -1 ? source.length : end + 1;
        out += source.slice(i, stop);
        i = stop;
        stack.pop();
        continue;
      } else if (ch === "<") stack.push({ kind: "tag" });
      out += blankText && ch !== "{" && ch !== "<" && ch !== "\n" ? " " : ch;
      i++;
      continue;
    }

    if (mode.kind === "tag") {
      if (ch === '"' || ch === "'") {
        const stop = skipString(source, i);
        out += source.slice(i, stop);
        i = stop;
        continue;
      }
      if (ch === "{") stack.push({ kind: "code", depth: 0 });
      else if (ch === "/" && next === ">") {
        stack.pop();
        out += "/>";
        i += 2;
        continue;
      } else if (ch === ">") stack[stack.length - 1] = { kind: "text" };
      out += ch;
      i++;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      const stop = skipString(source, i);
      out += source.slice(i, stop);
      i = stop;
    } else if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i++;
    } else if (ch === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += source.slice(i, stop).replace(/[^\n]/g, "");
      i = stop;
    } else if (ch === "<" && opensJsx(source, i)) {
      stack.push({ kind: "tag" });
      out += ch;
      i++;
    } else {
      if (ch === "{") mode.depth++;
      if (ch === "}") {
        if (mode.depth === 0 && stack.length > 1) stack.pop();
        else mode.depth--;
      }
      out += ch;
      i++;
    }
  }
  return out;
};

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
export const readImports = (source: string): string[] => {
  const code = stripComments(source);
  return IMPORT_PATTERNS.flatMap((pattern) =>
    [...code.matchAll(pattern)].map((m) => ({
      at: m.index,
      spec: m[1] as string,
    })),
  )
    .sort((a, b) => a.at - b.at)
    .map((m) => m.spec);
};
