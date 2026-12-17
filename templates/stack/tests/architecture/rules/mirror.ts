/**
 * @file mirror.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every lib and utils module has a test in tests/, and every test has a source.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { read, sourceFiles, type Violation } from "./files";

const EXPORTED_FUNCTION =
  /^export\s+(?:default\s+)?(?:async\s+)?function\b|^export\s+const\s+\w+\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\(|\w+\s*=>)/m;
const NOT_MIRRORED = /^tests\/(?:architecture|_helpers|fixtures|bench)\//;

/** `src/lib/a/b.ts` to `lib/a/b`. */
const stem = (file: string): string =>
  file.replace(/^src\//, "").replace(/\.tsx?$/, "");

/**
 * Logic modules need a mirrored test; tests need a source to mirror.
 * A test may add an aspect: `tests/utils/slug.unicode.test.ts` covers `src/utils/slug.ts`.
 * @param root Project root.
 */
export function checkTestMirror(root: string): Violation[] {
  const tests = sourceFiles(root, "tests", /\.test\.tsx?$/).filter(
    (t) => !NOT_MIRRORED.test(t),
  );
  const testStems = new Set(
    tests.flatMap((t) => {
      const s = t.replace(/^tests\//, "").replace(/\.test\.tsx?$/, "");
      const parts = s.split(".");
      return parts.length > 1 ? [s, parts.slice(0, -1).join(".")] : [s];
    }),
  );

  const missing = sourceFiles(root)
    .filter(
      (f) =>
        /^src\/(lib|utils)\//.test(f) && EXPORTED_FUNCTION.test(read(root, f)),
    )
    .filter((f) => !testStems.has(stem(f)))
    .map((f) => ({
      rule: "test-mirror",
      path: f,
      message: `${f} has exported functions but no test: add tests/${stem(f)}.test.ts`,
    }));

  const exists = (s: string): boolean =>
    [".ts", ".tsx"].some((ext) =>
      fs.existsSync(path.join(root, "src", s + ext)),
    );
  const orphans = tests
    .filter((t) => {
      const s = t.replace(/^tests\//, "").replace(/\.test\.tsx?$/, "");
      const parts = s.split(".");
      return (
        !exists(s) &&
        !(parts.length > 1 && exists(parts.slice(0, -1).join(".")))
      );
    })
    .map((t) => ({
      rule: "test-mirror",
      path: t,
      message: `${t} tests nothing in src/: move it to mirror its source or delete it`,
    }));

  return [...missing, ...orphans];
}
