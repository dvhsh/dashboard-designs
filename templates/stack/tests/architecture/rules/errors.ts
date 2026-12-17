/**
 * @file errors.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description No error disappears silently, and logs go through the logger, not console.
 * @whererun [SERVER]
 */

import { read, sourceFiles, stripComments, type Violation } from "./files";

const EMPTY_CATCH = /catch\s*(?:\(\s*\w*\s*(?::\s*\w+)?\s*\))?\s*\{\s*\}/;
const OPEN_CATCH = /catch\s*(?:\(\s*\w*\s*(?::\s*\w+)?\s*\))?\s*\{\s*$/;
const OPEN_PROMISE_CATCH = /\.catch\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*\{\s*$/;
const PROMISE_SWALLOW = /\.catch\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:null|undefined|\{\s*\})\s*\)/;
const TRAILING_COMMENT = /\/\/|\/\*/;

/**
 * Empty catch blocks and `.catch(() => null)` need a comment saying why the error may be dropped:
 * inside the block or at the end of the same line. A comment on the line above does not count.
 * @param root Project root.
 */
export const checkSwallowedErrors = (root: string): Violation[] => {
  return sourceFiles(root).flatMap((file) => {
    const lines = read(root, file).split("\n");
    return lines.flatMap((line, i): Violation[] => {
      const next = lines.slice(i + 1).find((l) => l.trim() !== "") ?? "";
      const swallows =
        EMPTY_CATCH.test(line) ||
        PROMISE_SWALLOW.test(line) ||
        ((OPEN_CATCH.test(line) || OPEN_PROMISE_CATCH.test(line)) && /^\s*\}/.test(next));
      if (!swallows) return [];
      if (TRAILING_COMMENT.test(line.replace(/["'`][^"'`]*["'`]/g, ""))) return [];
      return [
        {
          rule: "swallowed-errors",
          path: file,
          message: `${file} line ${i + 1} drops an error: handle it, report it, or add a comment saying why it is safe to ignore`,
        },
      ];
    });
  });
};

/**
 * No `console.*` in `src/`. Use the logger so output is structured and redacted.
 * @param root Project root.
 */
export const checkNoConsole = (root: string): Violation[] => {
  return sourceFiles(root).flatMap((file) => {
    const code = stripComments(read(root, file)).replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
    return /\bconsole\.\w+/.test(code)
      ? [
          {
            rule: "no-console",
            path: file,
            message: `${file} uses console: log through the logger instead`,
          },
        ]
      : [];
  });
};

/**
 * House style is arrow functions: no `function` declarations or expressions in `src/` or
 * `tests/`. Generators (`function*`) are exempt because they have no arrow form.
 * @param root Project root.
 */
export const checkArrowFunctions = (root: string): Violation[] =>
  [...sourceFiles(root), ...sourceFiles(root, "tests")].flatMap((file) => {
    const code = stripComments(read(root, file)).replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
    return /(^|[^\w$.])function\s*(\w+\s*)?[<(]/m.test(code)
      ? [
          {
            rule: "arrow-functions",
            path: file,
            message: `${file} uses the function keyword: write const name = (...) => ... instead`,
          },
        ]
      : [];
  });
