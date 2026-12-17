/**
 * @file storage.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description File storage on Coolify: a local directory (mount a volume there).
 * @whererun [SERVER]
 */

import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { env } from "@/lib/env";
import { assertKey, type Storage } from "@/lib/storage-types";

const META = ".content-type";
const PAGE = 1000;

const missing = (error: unknown): boolean => (error as { code?: string })?.code === "ENOENT";

/** Every file path under a directory, skipping content-type sidecars. */
const walk = async (dir: string): Promise<string[]> => {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch((error: unknown) => {
    // A store nobody has written to yet has no directory: it holds no keys.
    if (missing(error)) return [];
    throw error;
  });
  const nested = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])),
  );
  return nested.flat().filter((f) => !f.endsWith(META));
};

/** Keys under a root directory, `/`-separated on every platform. */
const keysUnder = async (root: string): Promise<string[]> =>
  (await walk(root)).map((f) => path.relative(root, f).split(path.sep).join("/"));

/**
 * Storage in a directory. Keys map to paths under it; assertKey keeps them inside.
 * The content type sits beside each file in `<file>.content-type`.
 * @param dir Root directory; STORAGE_DIR by default.
 */
export const diskStorage = (dir: string = env.STORAGE_DIR): Storage => {
  const file = (key: string) => path.join(dir, assertKey(key));
  return {
    put: async (key, body, opts = {}) => {
      const target = file(key);
      await fs.mkdir(path.dirname(target), { recursive: true });
      const data =
        typeof body === "string" || body instanceof ArrayBuffer
          ? new Uint8Array(typeof body === "string" ? new TextEncoder().encode(body) : body)
          : new Uint8Array(await new Response(body).arrayBuffer());
      await fs.writeFile(target, data);
      if (opts.contentType) await fs.writeFile(target + META, opts.contentType);
      else await fs.rm(target + META, { force: true });
    },
    get: async (key) => {
      const target = file(key);
      try {
        await fs.access(target);
      } catch (error) {
        if (missing(error)) return null;
        throw error;
      }
      const contentType = await fs
        .readFile(target + META, "utf8")
        .catch((error: unknown): undefined => {
          // No sidecar means the file was stored without a content type.
          if (missing(error)) return undefined;
          throw error;
        });
      const stream = Readable.toWeb((await import("node:fs")).createReadStream(target));
      return { body: stream as ReadableStream, contentType };
    },
    remove: async (key) => {
      const target = file(key);
      await fs.rm(target, { force: true });
      await fs.rm(target + META, { force: true });
    },
    list: async (prefix, after) => {
      const keys = (await keysUnder(dir))
        .filter((k) => k.startsWith(prefix) && (after === undefined || k > after))
        .sort();
      const page = keys.slice(0, PAGE);
      return { keys: page, next: keys.length > PAGE ? (page.at(-1) ?? null) : null };
    },
  };
};

/** The app's storage. */
export const storage: Storage = diskStorage();
