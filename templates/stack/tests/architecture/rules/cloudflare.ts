/**
 * @file cloudflare.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cloudflare imports stay in the bindings module; Node-only packages stay out of Worker apps.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { read, sourceFiles, type Violation } from "./files";

const CLOUDFLARE_IMPORT = /from\s+["'](?:@opennextjs\/cloudflare|cloudflare:[\w-]+)["']/;
const NODE_ONLY_IMPORT = /from\s+["'](pino|pino-pretty|redis)["']/;

/** The one folder allowed to import OpenNext or `cloudflare:*` modules. */
const BINDINGS_DIR = "src/lib/cloudflare/";

/**
 * Only `src/lib/cloudflare/` imports `@opennextjs/cloudflare` or `cloudflare:*`; everything else
 * reads bindings through it, so tests and the Coolify target never load the Workers runtime.
 * @param root Project root.
 */
export const checkCloudflareIsolation = (root: string): Violation[] =>
  sourceFiles(root)
    .filter((file) => !file.startsWith(BINDINGS_DIR) && CLOUDFLARE_IMPORT.test(read(root, file)))
    .map((file) => ({
      rule: "cloudflare-isolation",
      path: file,
      message: `${file} imports Cloudflare's runtime: read bindings through @/lib/cloudflare/env`,
    }));

/**
 * A Worker app (one with `wrangler.jsonc`) never imports pino or redis: they need Node streams
 * and sockets a Worker does not have.
 * @param root Project root.
 */
export const checkNoNodeOnlyOnWorkers = (root: string): Violation[] => {
  if (!fs.existsSync(path.join(root, "wrangler.jsonc"))) return [];
  return sourceFiles(root).flatMap((file): Violation[] => {
    const match = read(root, file).match(NODE_ONLY_IMPORT);
    return match
      ? [
          {
            rule: "no-node-only-on-workers",
            path: file,
            message: `${file} imports ${match[1]}, which does not run on Workers`,
          },
        ]
      : [];
  });
};
