/**
 * @file rules.ts
 * @author {{owner}} (@{{github}})
 * @created 2026-12-16
 * @description House architecture rules as pure functions over a project root.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";

/** One broken rule, with the offending path relative to the project root. */
export type Violation = { rule: string; path: string; message: string };

/** Entries allowed directly inside `src/`. Mirrors references/folder-map.md. */
export const ALLOWED_SRC_ENTRIES = [
  "app",
  "components",
  "lib",
  "constants",
  "utils",
  "hooks",
  "types",
  "instrumentation.ts",
  "proxy.ts",
];

const HEADER_TAGS = [
  "@file",
  "@author",
  "@created",
  "@description",
  "@whererun",
];
const WHERERUN = /^\[(SERVER|CLIENT|SHARED)\]$/;
const CREATED = /^\d{4}-\d{2}-\d{2}$/;
const FORBIDDEN_ROOT =
  /^(eslint\.config\.\w+|\.eslintrc(\.\w+)?|\.eslintignore|\.prettierrc(\.\w+)?|prettier\.config\.\w+|\.prettierignore)$/;
const SKIP_DIRS = new Set(["node_modules", ".next", "fixtures"]);

/** Walk a directory and return every file path, skipping build and dependency folders. */
function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : walk(full);
    return [full];
  });
}

/** Turn an absolute path into a project-relative path with forward slashes. */
function rel(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}

/**
 * Every entry directly in `src/` must be on the folder map.
 * @param root Project root.
 * @returns One violation per unexpected entry.
 */
export function checkFolderMap(root: string): Violation[] {
  const src = path.join(root, "src");
  if (!fs.existsSync(src))
    return [{ rule: "folder-map", path: "src", message: "src/ is missing" }];
  return fs
    .readdirSync(src)
    .filter(
      (name) => !name.startsWith(".") && !ALLOWED_SRC_ENTRIES.includes(name),
    )
    .sort()
    .map((name) => ({
      rule: "folder-map",
      path: `src/${name}`,
      message: `src/${name} is not on the folder map (references/folder-map.md)`,
    }));
}

/**
 * Tests live in `tests/`, never next to source files.
 * @param root Project root.
 * @returns One violation per test file found under `src/`.
 */
export function checkNoColocatedTests(root: string): Violation[] {
  return walk(path.join(root, "src"))
    .filter((file) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file))
    .map((file) => ({
      rule: "no-colocated-tests",
      path: rel(root, file),
      message: `${rel(root, file)} must move to tests/, mirroring src/`,
    }));
}

/**
 * Every source file opens with the house header block.
 * @param root Project root.
 * @param dirs Folders to check, relative to root.
 * @returns One violation per file with a missing tag or a bad `@whererun`.
 */
export function checkFileHeaders(
  root: string,
  dirs: string[] = ["src", "tests"],
): Violation[] {
  const files = dirs.flatMap((d) => walk(path.join(root, d)));
  return files
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".d.ts"))
    .flatMap((file): Violation[] => {
      const p = rel(root, file);
      const fail = (message: string): Violation[] => [
        { rule: "file-header", path: p, message: `${p} ${message}` },
      ];
      const text = fs.readFileSync(file, "utf8");
      const block = text.match(/^\s*\/\*\*([\s\S]*?)\*\//)?.[1];
      if (!block) {
        const directive = text.match(/^\s*["'](use \w+)["']/)?.[1];
        if (directive && HEADER_TAGS.every((tag) => text.includes(tag)))
          return fail(`header must come before "${directive}"`);
      }
      const missing = HEADER_TAGS.filter((tag) => !block?.includes(tag));
      if (!block || missing.length > 0)
        return fail(`header is missing ${missing.join(", ")}`);
      const created = block.match(/@created\s+(\S+)/)?.[1] ?? "";
      if (!CREATED.test(created))
        return fail(`@created must be YYYY-MM-DD, got ${created || "nothing"}`);
      const where = block.match(/@whererun\s+(\S+)/)?.[1] ?? "";
      if (!WHERERUN.test(where))
        return fail(
          `@whererun must be [SERVER], [CLIENT] or [SHARED], got ${where || "nothing"}`,
        );
      return [];
    });
}

/**
 * Biome is the only linter and formatter: no ESLint or Prettier config at the root.
 * @param root Project root.
 * @returns One violation per leftover config file.
 */
export function checkForbiddenFiles(root: string): Violation[] {
  return fs
    .readdirSync(root)
    .filter((name) => FORBIDDEN_ROOT.test(name))
    .sort()
    .map((name) => ({
      rule: "forbidden-files",
      path: name,
      message: `${name}: remove it, Biome is the only linter and formatter`,
    }));
}

/**
 * Every dependency in package.json must be on the approved list.
 * @param root Project root.
 * @param allowed Approved package names.
 * @returns One violation per unapproved package.
 */
export function checkDependencies(
  root: string,
  allowed: string[],
): Violation[] {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf8"),
  );
  const names = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
  }).sort();
  return names
    .filter((name) => !allowed.includes(name))
    .map((name) => ({
      rule: "dependencies",
      path: name,
      message: `${name} is not in docs/dependencies.md: build it in-house or get approval`,
    }));
}

/**
 * Read package names from the first backticked column of a Markdown table.
 * @param markdown Contents of dependencies.md.
 */
export function parseAllowedDeps(markdown: string): string[] {
  return [...markdown.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map(
    (m) => m[1] as string,
  );
}
