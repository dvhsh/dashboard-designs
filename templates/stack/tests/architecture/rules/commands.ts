/**
 * @file commands.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Command checks: global key listeners go through useShortcut, every shortcut id
 *   used exists in src/constants/shortcuts.ts, and every NAV href is a real page.
 * @whererun [SERVER]
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { code, violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

const HOOK = "src/components/shared/use-shortcut.ts";
const SHORTCUTS = "src/constants/shortcuts.ts";
const NAV = "src/constants/nav.ts";

/**
 * Key listeners on `document` or `window` only in use-shortcut.ts, so every shortcut is in the
 * registry and the `?` sheet. Element `onKeyDown` handlers are fine.
 * @param root Project root.
 */
export const checkKeydownListeners = (root: string): Violation[] =>
  code(root)
    .filter((f) => f !== HOOK)
    .flatMap((file) =>
      /\b(?:document|window)\.addEventListener\(\s*["'`]key(?:down|up)["'`]/.test(
        stripComments(read(root, file)),
      )
        ? [
            violation(
              "keydown-listeners",
              file,
              "global key listener: register a shortcut and use useShortcut",
            ),
          ]
        : [],
    );

/** Ids declared in the registry. */
const registered = (root: string): Set<string> =>
  existsSync(path.join(root, SHORTCUTS))
    ? new Set(
        [...read(root, SHORTCUTS).matchAll(/\bid:\s*["']([^"']+)["']/g)].map((m) => m[1] as string),
      )
    : new Set();

/**
 * Every `useShortcut("x")` and `shortcut: "x"` names an id in src/constants/shortcuts.ts.
 * @param root Project root.
 */
export const checkShortcutIds = (root: string): Violation[] => {
  const ids = registered(root);
  return code(root).flatMap((file) =>
    [
      ...stripComments(read(root, file)).matchAll(
        /\b(?:useShortcut\(\s*|shortcut:\s*)["'`]([^"'`]+)["'`]/g,
      ),
    ]
      .map((m) => m[1] as string)
      .filter((id) => !ids.has(id))
      .map((id) => violation("shortcut-ids", file, `shortcut "${id}" is not in ${SHORTCUTS}`)),
  );
};

/** A page route's URL pattern: route groups dropped, `[param]` matches one segment. */
const routePattern = (file: string): RegExp => {
  const segments = path.posix
    .dirname(file.replace(/^src\/app\/?/, ""))
    .split("/")
    .filter((s) => s && s !== "." && !/^\(.*\)$/.test(s))
    .map((s) =>
      /^\[\[?\.\.\./.test(s)
        ? ".*"
        : /^\[.*\]$/.test(s)
          ? "[^/]+"
          : s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    );
  return new RegExp(`^/${segments.join("/")}$`);
};

/**
 * Every NAV href matches a page.tsx under src/app.
 * @param root Project root.
 */
export const checkNavRoutes = (root: string): Violation[] => {
  if (!existsSync(path.join(root, NAV))) return [];
  const pages = sourceFiles(root, "src/app", /\/page\.tsx$/).map(routePattern);
  return [...stripComments(read(root, NAV)).matchAll(/\bhref:\s*["'`]([^"'`]+)["'`]/g)]
    .map((m) => (m[1] as string).split(/[?#]/)[0] as string)
    .filter((href) => !pages.some((p) => p.test(href)))
    .map((href) => violation("nav-routes", NAV, `NAV href "${href}" has no page`));
};
