/**
 * @file boundaries.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Import boundaries between component tiers (ui, shared, areas) and lib.
 * @whererun [SERVER]
 */

import path from "node:path";
import { read, readImports, sourceFiles, type Violation } from "./files";

/** One import direction rule. `target` is a repo path (`src/...`) or a package name. */
export type BoundaryRule = {
  name: string;
  from: RegExp;
  forbid: (target: string, fromPath: string) => boolean;
  fix: string;
};

const TIERS = new Set(["ui", "shared"]);

/** Database drivers and query builders. */
const DB_DRIVERS = /^(?:mongodb|pg|@electric-sql\/pglite|drizzle-orm|postgres|mysql2)(?:\/|$)/;

/** The files allowed to import them. */
const DB_ADAPTERS = new Set(["src/lib/db/adapter.ts"]);

/** The component folder a path sits in (`ui`, `shared` or an area), if any. */
const componentFolder = (p: string): string | undefined =>
  /^src\/components\/([^/]+)\//.exec(p)?.[1];

/**
 * Resolve an import specifier to a repo path. Packages come back unchanged.
 * @param spec Import specifier.
 * @param fromPath Importing file, relative to root.
 */
export const resolveImport = (spec: string, fromPath: string): string => {
  if (spec.startsWith("@/")) return `src/${spec.slice(2)}`;
  if (spec.startsWith("."))
    return path.posix.normalize(path.posix.join(path.posix.dirname(fromPath), spec));
  return spec;
};

/** House import rules. Mirrors references/folder-map.md. */
export const HOUSE_BOUNDARIES: BoundaryRule[] = [
  {
    name: "area-isolation",
    from: /^src\/components\/[^/]+\//,
    forbid: (target, fromPath) => {
      const own = componentFolder(fromPath);
      const other = componentFolder(target);
      return (
        own !== undefined &&
        !TIERS.has(own) &&
        other !== undefined &&
        other !== own &&
        !TIERS.has(other)
      );
    },
    fix: "an area may not import another area: move it to shared/ and make it generic",
  },
  {
    name: "ui-is-leaf",
    from: /^src\/components\/ui\//,
    forbid: (target) =>
      /^src\/(lib|app)\//.test(target) ||
      (target.startsWith("src/components/") && componentFolder(target) !== "ui"),
    fix: "ui/ holds primitives only: import from utils/ or constants/, never lib, app or other components",
  },
  {
    name: "shared-uses-ui-only",
    from: /^src\/components\/shared\//,
    forbid: (target) => {
      const other = componentFolder(target);
      return target.startsWith("src/app/") || (other !== undefined && !TIERS.has(other));
    },
    fix: "shared/ may use ui/ and shared/ only: pass area data in as props",
  },
  {
    name: "lib-is-leaf",
    from: /^src\/(lib|utils|constants)\//,
    forbid: (target) => /^src\/(components|app)\//.test(target),
    fix: "lib, utils and constants never import components or app",
  },
  {
    name: "utils-constants-pure",
    from: /^src\/(utils|constants)\//,
    forbid: (target) => target.startsWith("src/lib/"),
    fix: "utils and constants are pure: move the shared logic into utils/ or the call into lib/",
  },
  {
    name: "db-driver-isolation",
    from: /^src\//,
    forbid: (target, fromPath) => DB_DRIVERS.test(target) && !DB_ADAPTERS.has(fromPath),
    fix: "only src/lib/db/adapter.ts imports a database driver: use getDb() and the Repo interface",
  },
];

/**
 * Check every import in `src/` against the boundary rules.
 * @param root Project root.
 * @param rules Rules to apply.
 * @returns One violation per forbidden import.
 */
export const checkBoundaries = (
  root: string,
  rules: BoundaryRule[] = HOUSE_BOUNDARIES,
): Violation[] => {
  return sourceFiles(root).flatMap((file) =>
    readImports(read(root, file)).flatMap((spec) => {
      const target = resolveImport(spec, file);
      return rules
        .filter((r) => r.from.test(file) && r.forbid(target, file))
        .map((r) => ({
          rule: r.name,
          path: file,
          message: `${file} imports ${target}: ${r.fix}`,
        }));
    }),
  );
};
