/**
 * @file tenant.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Rule: a workspace's collection is reached only through scopedRepo, so no query can forget which workspace it serves.
 * @whererun [SERVER]
 */

import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { code, violation } from "./design";
import { read, stripComments, type Violation } from "./files";

const COLLECTIONS = "src/lib/db/collections";
const SCOPED = "src/lib/db/scoped.ts";
const ORG = /\bdefineOrgCollection\s*[<(]/;

/** Collection files (module names) that declare a defineOrgCollection. */
const orgFiles = (root: string): string[] => {
  const dir = path.join(root, COLLECTIONS);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && ORG.test(read(root, `${COLLECTIONS}/${f}`)))
    .map((f) => f.replace(/\.ts$/, ""));
};

/**
 * A workspace collection reached any way but scopedRepo. Structural, so renames and aliases do
 * not slip past: a file that imports a workspace collection may not call `repo(` at all, and
 * `defineOrgCollection` may only appear in src/lib/db/collections/.
 * @param root Project root.
 */
export const checkTenantScope = (root: string): Violation[] => {
  const files = orgFiles(root);
  const imports = files.length
    ? new RegExp(`from\\s*["']@/lib/db/collections/(?:${files.join("|")})["']`)
    : null;
  return code(root).flatMap((file): Violation[] => {
    const src = stripComments(read(root, file));
    const found: Violation[] = [];
    if (
      /\bdefineOrgCollection\s*[<(]/.test(src) &&
      !file.startsWith(`${COLLECTIONS}/`) &&
      file !== "src/lib/db/types.ts"
    )
      found.push(violation("tenant-scope", file, `defineOrgCollection outside ${COLLECTIONS}`));
    if (imports && file !== SCOPED && imports.test(src) && /\brepo\s*\(/.test(src))
      found.push(
        violation(
          "tenant-scope",
          file,
          "imports a workspace collection and calls repo(): use scopedRepo(db, collection, orgId)",
        ),
      );
    return found;
  });
};
