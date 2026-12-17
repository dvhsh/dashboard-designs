/**
 * @file server.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server-only rules: "use server" exports and cache scoping.
 * @whererun [SERVER]
 */

import { read, sourceFiles, stripComments, type Violation } from "./files";

const ALLOWED_EXPORT =
  /^export\s+(?:default\s+)?(?:async\s+function\b|const\s+\w+\s*(?::[^=]+)?=\s*async\b)/;

/**
 * Files starting with "use server" export only async functions.
 * Next.js accepts other exports at build time and crashes on the first action call.
 * @param root Project root.
 */
export function checkUseServerExports(root: string): Violation[] {
  return sourceFiles(root).flatMap((file) => {
    const code = stripComments(read(root, file));
    if (!/^\s*["']use server["']/.test(code)) return [];
    return code
      .split("\n")
      .filter((line) => /^export\b/.test(line) && !ALLOWED_EXPORT.test(line))
      .map((line) => ({
        rule: "use-server-exports",
        path: file,
        message: `${file} exports \`${line.trim().slice(0, 60)}\`: a "use server" file may export only async functions; move types and constants to another file`,
      }));
  });
}
