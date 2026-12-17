/**
 * @file components.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One component per file, file names that match, route files that only compose.
 * @whererun [SERVER]
 */

import path from "node:path";
import { read, sourceFiles, stripComments, type Violation } from "./files";

const ROUTE_FILES = new Set([
  "page",
  "layout",
  "loading",
  "error",
  "not-found",
  "global-error",
  "template",
  "default",
]);

const DECLARATIONS = [
  /(?:^|[\s;])(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Z]\w*)\s*[<(]/g,
  /(?:^|[\s;])(?:export\s+)?(?:const|let)\s+([A-Z]\w*)\s*(?::(?:[^=;]|=>)+?)?=(?!>)\s*(?:async\s*)?(?:<[^>]*>\s*\(|\(|\w+\s*=>|(?:React\.)?(?:memo|forwardRef)\()/g,
];

/**
 * Names of React components declared in a file (PascalCase functions or arrow consts).
 * @param source File contents.
 */
export function componentNames(source: string): string[] {
  const code = stripComments(source);
  const names = DECLARATIONS.flatMap((re) =>
    [...code.matchAll(re)].map((m) => m[1] as string),
  );
  return [...new Set(names)];
}

/** `invite-user-dialog` to `InviteUserDialog`. */
const pascal = (kebab: string): string =>
  kebab.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

/** `InviteUserDialog` to `invite-user-dialog`. */
const kebab = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const tsx = (root: string): string[] => sourceFiles(root, "src", /\.tsx$/);
const base = (file: string): string => path.posix.basename(file, ".tsx");

/**
 * Every `.tsx` file declares at most one component. Route files are checked separately;
 * `src/components/ui/` is exempt because shadcn primitives ship as compound files.
 * @param root Project root.
 */
export function checkOneComponentPerFile(root: string): Violation[] {
  return (
    tsx(root)
      // shadcn primitives are compound files (Card, CardHeader, CardContent): ui/ is exempt.
      .filter(
        (file) =>
          !ROUTE_FILES.has(base(file)) &&
          !file.startsWith("src/components/ui/"),
      )
      .flatMap((file) => {
        const names = componentNames(read(root, file));
        if (names.length <= 1) return [];
        const own = names.find((n) => kebab(n) === base(file)) ?? names.at(-1);
        const extra = names.filter((n) => n !== own);
        return [
          {
            rule: "one-component-per-file",
            path: file,
            message: `${file} declares ${names.join(", ")}: ${extra
              .map((n) => `move ${n} to ${kebab(n)}.tsx`)
              .join(", ")}`,
          },
        ];
      })
  );
}

/**
 * A file in `src/components/` is named after the component it exports.
 * @param root Project root.
 */
export function checkComponentFileNames(root: string): Violation[] {
  return tsx(root)
    .filter((file) => file.startsWith("src/components/"))
    .flatMap((file) => {
      const names = componentNames(read(root, file));
      if (names.length === 0 || names.includes(pascal(base(file)))) return [];
      return [
        {
          rule: "component-file-name",
          path: file,
          message: `${file} exports ${names[0]}: rename the file to ${kebab(names[0] as string)}.tsx`,
        },
      ];
    });
}

/**
 * Route files (`page`, `layout`, `loading`, `error`, ...) declare only their default export.
 * @param root Project root.
 */
export function checkRouteFilesCompose(root: string): Violation[] {
  return tsx(root)
    .filter(
      (file) => file.startsWith("src/app/") && ROUTE_FILES.has(base(file)),
    )
    .flatMap((file) => {
      const source = stripComments(read(root, file));
      const fallback = /export\s+default\s+([A-Z]\w*)\s*;/.exec(source)?.[1];
      const named =
        /export\s+default\s+(?:async\s+)?function\s+([A-Z]\w*)/.exec(
          source,
        )?.[1] ?? fallback;
      const extra = componentNames(source).filter((n) => n !== named);
      if (extra.length === 0) return [];
      return [
        {
          rule: "route-files-compose",
          path: file,
          message: `${file} declares ${extra.join(", ")}: move each to src/components/<area>/ and import it`,
        },
      ];
    });
}
