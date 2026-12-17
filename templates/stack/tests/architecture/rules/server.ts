/**
 * @file server.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server-only rules: "use server" exports and cache scoping.
 * @whererun [SERVER]
 */

import { read, sourceFiles, stripComments, type Violation } from "./files";

const ALLOWED_EXPORT =
  /^export\s+(?:default\s+)?(?:async\s+function\b|const\s+\w+\s*(?::(?:[^=;]|=>)+?)?=(?!>)\s*(?:async\b|\w+\([^)]*\basync\b))/;
const LOCAL_EXPORT = /^export\s*\{([^}]*)\}\s*;?\s*$/;

/** Names declared async in a file: `async function a` or `const a = async`. */
const asyncNames = (code: string): Set<string> =>
  new Set(
    [
      ...code.matchAll(/async\s+function\s+(\w+)/g),
      ...code.matchAll(/const\s+(\w+)\s*(?::[^=]+)?=\s*async\b/g),
    ].map((m) => m[1] as string),
  );

/**
 * Files starting with "use server" export only async functions.
 * Next.js accepts other exports at build time and crashes on the first action call.
 * @param root Project root.
 */
export const checkUseServerExports = (root: string): Violation[] => {
  return sourceFiles(root).flatMap((file) => {
    const code = stripComments(read(root, file));
    if (!/^\s*["']use server["']/.test(code)) return [];
    return code
      .split("\n")
      .filter((line) => {
        if (!/^export\b/.test(line) || ALLOWED_EXPORT.test(line)) return false;
        const local = LOCAL_EXPORT.exec(line)?.[1];
        if (!local) return true;
        const names = asyncNames(code);
        return !local
          .split(",")
          .map((n) => n.trim().split(/\s+as\s+/)[0] ?? "")
          .filter(Boolean)
          .every((n) => names.has(n));
      })
      .map((line) => ({
        rule: "use-server-exports",
        path: file,
        message: `${file} exports \`${line.trim().slice(0, 60)}\`: a "use server" file may export only async functions; move types and constants to another file`,
      }));
  });
};

const SENSITIVE =
  /(?:^|\/)(?:auth|session|api-?keys?|audit|passkey|two-factor|permissions?|secrets?)(?:\/|\.|-)/;
const CACHED_FN =
  /(?:function\s+(\w+)\s*\(([^)]*)\)|const\s+(\w+)\s*=\s*async\s*\(([^)]*)\)\s*=>)[^{]*\{\s*["']use cache(?::\s*\w+)?["']/g;

/**
 * Cached reads take a CacheScope so one org's or user's data is never served to another,
 * and auth, session, key, audit and permission code never caches.
 * @param root Project root.
 * @param sensitive Paths that must never cache.
 */
export const checkCacheScope = (root: string, sensitive: RegExp = SENSITIVE): Violation[] => {
  return sourceFiles(root)
    .filter((f) => f.startsWith("src/lib/"))
    .flatMap((file): Violation[] => {
      const code = stripComments(read(root, file));
      if (!/["']use cache/.test(code)) return [];
      if (sensitive.test(file))
        return [
          {
            rule: "cache-scope",
            path: file,
            message: `${file} uses "use cache": auth, session, key, secret, audit and permission code must never cache`,
          },
        ];
      if (/^\s*["']use cache/.test(code))
        return [
          {
            rule: "cache-scope",
            path: file,
            message: `${file} has a file-level "use cache": put "use cache" inside each function and give it a CacheScope parameter`,
          },
        ];
      return [...code.matchAll(CACHED_FN)]
        .filter((m) => !/:\s*CacheScope\b/.test(m[2] ?? m[4] ?? ""))
        .map((m) => ({
          rule: "cache-scope",
          path: file,
          message: `${file} caches ${m[1] ?? m[3]} without a scope: add a \`scope: CacheScope\` parameter`,
        }));
    });
};
