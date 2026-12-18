/**
 * @file governance.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Copy and route governance: no em or en dash as punctuation in visible text, and
 *   every page reachable from the nav or a named parent link.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { violation } from "./design";
import { read, sourceFiles, stripComments, type Violation } from "./files";

/** A lone dash used as an empty-cell placeholder, as a string or as JSX text. */
const PLACEHOLDER = /(["'`])[–—]\1|>\s*[–—]\s*</g;

/** A string or template literal, one line or many. */
const STRING = /(["'`])(?:\\.|(?!\1)[^\\])*\1/g;

/**
 * Em or en dash in a string literal or JSX text under src/app and src/components (comments
 * stripped). A lone dash placeholder passes.
 * @param root Project root.
 */
export const checkNoDashes = (root: string): Violation[] =>
  [
    ...sourceFiles(root, "src/app", /\.tsx$/),
    ...sourceFiles(root, "src/components", /\.tsx$/),
  ].flatMap((file) => {
    const text = stripComments(read(root, file));
    const masked = text.replace(PLACEHOLDER, (m) => " ".repeat(m.length));
    // Code alone: JSX text and string literals blanked, same length. A dash left there is in a
    // regex or code, not copy.
    const codeOnly = stripComments(masked, true).replace(STRING, (m) => " ".repeat(m.length));
    return [...masked.matchAll(/[–—]/g)]
      .filter((m) => !/[–—]/.test(codeOnly[m.index] ?? ""))
      .map((m) =>
        violation(
          "no-dashes",
          file,
          `${file}:${text.slice(0, m.index).split("\n").length} uses a dash as punctuation: use a comma, colon or parentheses`,
        ),
      );
  });

const NAV = "src/constants/nav.ts";
const TARGET_NAV = "src/constants/target-nav.ts";

/**
 * The route a page file serves, with `(group)`, `@slot` and the `[locale]` segment dropped and
 * `[param]` kept. English is served unprefixed, so `/overview` is the route either way.
 * @param file Repo-relative page path.
 */
export const routeOf = (file: string): string =>
  `/${file
    .replace(/^src\/app\/?/, "")
    .replace(/\/?page\.tsx$/, "")
    .split("/")
    .filter((s) => s && s !== "[locale]" && !/^\([^.].*\)$/.test(s) && !s.startsWith("@"))
    .join("/")}`;

type ParentEntry = { route: string; file?: string; link?: string };

/** `PARENT_LINKED` entries read from nav.ts source: route, file and optional double-quoted link. */
const parentEntries = (source: string): ParentEntry[] => {
  const start = /PARENT_LINKED\b[^=]*=\s*\{/.exec(source);
  if (!start) return [];
  let depth = 1;
  let end = start.index + start[0].length;
  while (end < source.length && depth > 0) {
    if (source[end] === "{") depth++;
    else if (source[end] === "}") depth--;
    end++;
  }
  const block = source.slice(start.index + start[0].length, end - 1);
  return [...block.matchAll(/["']([^"']+)["']\s*:\s*\{((?:"(?:[^"\\]|\\.)*"|[^}"])*)\}/g)].map(
    (m) => {
      const body = m[2] as string;
      return {
        route: m[1] as string,
        file: /\bfile:\s*["']([^"']+)["']/.exec(body)?.[1],
        link: /\blink:\s*"((?:[^"\\]|\\.)*)"/.exec(body)?.[1]?.replace(/\\(.)/g, "$1"),
      };
    },
  );
};

/**
 * Every page is reachable: the root, a NAV or TARGET_NAV href, or a `PARENT_LINKED` entry whose file holds the
 * link (`href="<route>"` by default; dynamic routes must name `link`). Entries are checked in
 * reverse: a route with no page, a missing file or a lost link fails.
 * @param root Project root.
 */
export const checkReachability = (root: string): Violation[] => {
  if (!fs.existsSync(path.join(root, NAV))) return [];
  const source = stripComments(read(root, NAV));
  const targetNav = fs.existsSync(path.join(root, TARGET_NAV))
    ? stripComments(read(root, TARGET_NAV))
    : "";
  const navHrefs = new Set(
    [...`${source}\n${targetNav}`.matchAll(/\bhref:\s*["'`]([^"'`]+)["'`]/g)].map(
      (m) => (m[1] as string).split(/[?#]/)[0] as string,
    ),
  );
  const entries = parentEntries(source);
  const routes = sourceFiles(root, "src/app", /\/page\.tsx$/).map(routeOf);
  const bad = (route: string, why: string) => violation("reachability", NAV, `${route} ${why}`);

  const orphans = routes
    // A catch-all page only answers unknown paths with a 404; nothing links to it.
    .filter((r) => r !== "/" && !r.startsWith("/[...") && !entries.some((e) => e.route === r))
    .filter((r) => r.includes("[") || !navHrefs.has(r))
    .map((r) =>
      bad(
        r,
        r.includes("[")
          ? "is a dynamic page with no PARENT_LINKED entry: name the file that links to it and the link text"
          : "is in neither NAV nor PARENT_LINKED: add it to the nav or name the parent file that links to it",
      ),
    );

  const stale = entries.flatMap((e): Violation[] => {
    if (!routes.includes(e.route)) return [bad(e.route, "is in PARENT_LINKED but has no page")];
    if (!e.file || !fs.existsSync(path.join(root, e.file)))
      return [bad(e.route, `names ${e.file ?? "no file"}, which does not exist`)];
    if (e.route.includes("[") && !e.link)
      return [bad(e.route, "is dynamic: its PARENT_LINKED entry needs a link")];
    const link = e.link ?? `href="${e.route}"`;
    return stripComments(read(root, e.file)).includes(link)
      ? []
      : [bad(e.route, `has no link in ${e.file}`)];
  });

  return [...orphans, ...stale];
};
