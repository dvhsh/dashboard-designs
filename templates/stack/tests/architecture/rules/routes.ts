/**
 * @file routes.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Route conventions: metadata, loading skeletons, error boundaries, UI primitives.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** `title` at the top level of the exported metadata object, not `openGraph.title`. */
function topLevelTitle(code: string): string | undefined {
  const start = /export\s+const\s+metadata\b[^=]*=\s*\{/.exec(code);
  if (!start) return undefined;
  let depth = 1;
  for (
    let i = start.index + start[0].length;
    i < code.length && depth > 0;
    i++
  ) {
    const ch = code[i];
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (depth === 1 && !/\w/.test(code[i - 1] ?? "")) {
      const m = /^title\s*:\s*["'`]([^"'`]+)["'`]/.exec(code.slice(i));
      if (m) return m[1];
    }
  }
  return undefined;
}

const pages = (root: string): string[] =>
  sourceFiles(root, "src/app", /\/page\.tsx$/);

/**
 * Every page exports `metadata` or `generateMetadata`; static titles are unique.
 * @param root Project root.
 */
export function checkMetadata(root: string): Violation[] {
  const titles = new Map<string, string[]>();
  const missing = pages(root).flatMap((file): Violation[] => {
    const code = stripComments(read(root, file));
    const title = topLevelTitle(code);
    if (title) titles.set(title, [...(titles.get(title) ?? []), file]);
    return /export\s+(?:const\s+(?:metadata|generateMetadata)\b|(?:async\s+)?function\s+generateMetadata\b)/.test(
      code,
    )
      ? []
      : [
          {
            rule: "metadata",
            path: file,
            message: `${file} has no metadata: export \`metadata\` or \`generateMetadata\``,
          },
        ];
  });
  const dupes = [...titles].flatMap(([title, files]) =>
    files.length < 2
      ? []
      : files.map((file) => ({
          rule: "metadata",
          path: file,
          message: `${file} shares the title "${title}" with ${files.filter((f) => f !== file).join(", ")}: titles must be unique`,
        })),
  );
  return [...missing, ...dupes];
}

/**
 * Every page has a `loading.tsx` in its segment or an ancestor, and each loading file
 * renders a shared skeleton from `@/components/shared/`.
 * @param root Project root.
 */
export function checkLoadingFiles(root: string): Violation[] {
  const has = (dir: string) =>
    fs.existsSync(path.join(root, dir, "loading.tsx"));
  const uncovered = pages(root).flatMap((file): Violation[] => {
    let dir = path.posix.dirname(file);
    while (dir.startsWith("src/app")) {
      if (has(dir)) return [];
      dir = path.posix.dirname(dir);
    }
    return [
      {
        rule: "loading-files",
        path: file,
        message: `${file} streams with no loading state: add loading.tsx in its segment or a parent`,
      },
    ];
  });
  const unshared = sourceFiles(root, "src/app", /\/loading\.tsx$/)
    .filter(
      (f) =>
        !/import\s+(?:\w*Skeleton\b[^;]*?|[^;]*?\{[^}]*\w+Skeleton\b[^}]*\})\s+from\s*["'](?:@\/|(?:\.\.\/)+)components\/shared\//.test(
          read(root, f),
        ),
    )
    .map((f) => ({
      rule: "loading-files",
      path: f,
      message: `${f} must render a *Skeleton imported from @/components/shared/`,
    }));
  return [...uncovered, ...unshared];
}

/**
 * The set of error boundaries in `src/app` equals the expected list.
 * @param root Project root.
 * @param expected Relative paths of every `error.tsx`, `global-error.tsx` and `not-found.tsx`.
 */
export function checkBoundaryInventory(
  root: string,
  expected: string[],
): Violation[] {
  const found = sourceFiles(
    root,
    "src/app",
    /\/(error|global-error|not-found)\.tsx$/,
  );
  const missing = expected
    .filter((f) => !found.includes(f))
    .map((f) => ({
      rule: "boundary-inventory",
      path: f,
      message: `${f} is missing: every app needs its error boundaries`,
    }));
  const extra = found
    .filter((f) => !expected.includes(f))
    .map((f) => ({
      rule: "boundary-inventory",
      path: f,
      message: `${f} is new: add it to EXPECTED_BOUNDARIES in tests/architecture/config.ts`,
    }));
  return [...missing, ...extra];
}

const RAW_ELEMENT = /<(button|input|select|textarea|label|dialog)[\s/>]/;

/**
 * Raw form and dialog elements live only in `src/components/ui/`.
 * @param root Project root.
 */
export function checkUiPrimitives(root: string): Violation[] {
  return sourceFiles(root, "src", /\.tsx$/)
    .filter((f) => !f.startsWith("src/components/ui/"))
    .flatMap((file) => {
      const code = stripComments(read(root, file)).replace(
        /(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g,
        '""',
      );
      const tag = RAW_ELEMENT.exec(code)?.[1];
      return tag
        ? [
            {
              rule: "ui-primitives",
              path: file,
              message: `${file} renders a raw <${tag}>: use the primitive from @/components/ui/`,
            },
          ]
        : [];
    });
}
