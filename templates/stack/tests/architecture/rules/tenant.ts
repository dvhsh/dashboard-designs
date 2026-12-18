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
const ORG = /export\s+const\s+(\w+)\s*=\s*defineOrgCollection\b/g;

/** Names of the collections declared with defineOrgCollection. */
const orgCollections = (root: string): string[] => {
  const dir = path.join(root, COLLECTIONS);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".ts"))
    .flatMap((f) =>
      [...read(root, `${COLLECTIONS}/${f}`).matchAll(ORG)].map((m) => m[1] as string),
    );
};

/**
 * Any `.repo(<org collection>` outside src/lib/db/scoped.ts.
 * @param root Project root.
 */
export const checkTenantScope = (root: string): Violation[] => {
  const names = orgCollections(root);
  if (names.length === 0) return [];
  const direct = new RegExp(`\\.repo\\(\\s*(?:${names.join("|")})\\b`);
  return code(root)
    .filter((file) => file !== SCOPED)
    .flatMap((file) =>
      direct.test(stripComments(read(root, file)))
        ? [
            violation(
              "tenant-scope",
              file,
              "a workspace collection outside scopedRepo: use scopedRepo(db, collection, orgId)",
            ),
          ]
        : [],
    );
};
