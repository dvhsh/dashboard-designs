/**
 * @file storage.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description File storage on Coolify: a local directory (mount a volume there).
 * @whererun [SERVER]
 */

import { constants } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { assertKey, type Storage } from "@/lib/storage-types";

const PAGE = 1000;

/** Errors that mean the key's path is taken by a folder, a file or a symlink. */
const CLASH = new Set(["ENOTDIR", "EISDIR", "EEXIST", "ELOOP"]);

const codeOf = (error: unknown): unknown => (error as { code?: unknown } | null)?.code;
const missing = (error: unknown): boolean => codeOf(error) === "ENOENT";
const clash = (error: unknown): boolean => CLASH.has(String(codeOf(error)));

const conflict = (): AppError =>
  new AppError("CONFLICT", "That file name clashes with another stored file.");

/**
 * Whether `key` can hold a file under `base`: every folder on the way is a real folder (not a
 * file, not a symlink) and the key itself is a file or absent. `base` itself may be a symlink (an
 * operator's mount). Check, then open: a folder swapped for a symlink between the two is still
 * followed, which needs write access to STORAGE_DIR; `O_NOFOLLOW` covers the last part only.
 */
const usable = async (base: string, key: string): Promise<boolean> => {
  const parts = key.split("/");
  for (const [i, part] of parts.entries()) {
    const stat = await fs.lstat(path.join(base, ...parts.slice(0, i), part)).catch((error) => {
      // Nothing there yet: the rest of the path is free.
      if (missing(error)) return null;
      throw error;
    });
    if (stat === null) return true;
    if (stat.isSymbolicLink()) return false;
    if (i < parts.length - 1 ? !stat.isDirectory() : !stat.isFile()) return false;
  }
  return true;
};

/** Every regular file under a directory; symlinks are skipped, never followed. */
const walk = async (dir: string): Promise<string[]> => {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch((error: unknown) => {
    // A store nobody has written to yet has no directory: it holds no keys.
    if (missing(error)) return [];
    throw error;
  });
  const nested = await Promise.all(
    entries.map((e) => {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) return walk(full);
      return e.isFile() ? [full] : [];
    }),
  );
  return nested.flat();
};

/** Write a file without following a symlink at its path; a clash is CONFLICT. */
const writeFile = async (base: string, key: string, data: Uint8Array | string): Promise<void> => {
  if (!(await usable(base, key))) throw conflict();
  const target = path.join(base, key);
  try {
    await fs.mkdir(path.dirname(target), { recursive: true });
    const handle = await fs.open(
      target,
      constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW,
    );
    try {
      await handle.writeFile(data);
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (clash(error)) throw conflict();
    throw error;
  }
};

/** Open a stored file for reading; null when it is missing, a folder or behind a symlink. */
const openFile = async (base: string, key: string) => {
  if (!(await usable(base, key))) return null;
  return fs.open(path.join(base, key), constants.O_RDONLY | constants.O_NOFOLLOW).catch((error) => {
    // Gone, or swapped for a folder or symlink since the check: not a stored file.
    if (missing(error) || clash(error)) return null;
    throw error;
  });
};

/** Remove now-empty folders from the key's parent up to `base`, so the name is free again. */
const prune = async (base: string, key: string): Promise<void> => {
  const parts = key.split("/").slice(0, -1);
  for (let i = parts.length; i > 0; i--) {
    const removed = await fs.rmdir(path.join(base, ...parts.slice(0, i))).then(
      () => true,
      (error: unknown) => {
        // Not empty (siblings remain) or already gone: stop climbing.
        if (["ENOTEMPTY", "EEXIST", "ENOENT", "ENOTDIR"].includes(String(codeOf(error))))
          return false;
        throw error;
      },
    );
    if (!removed) return;
  }
};

/** Remove a stored file and the folders it leaves empty; a path that is not a file is left alone. */
const removeFile = async (base: string, key: string): Promise<void> => {
  if (!(await usable(base, key))) return;
  await fs.rm(path.join(base, key), { force: true });
  await prune(base, key);
};

/**
 * Storage in a directory. File bodies live under `<dir>/data/<key>`, content types under
 * `<dir>/meta/<key>`, so no key can collide with another key's metadata. assertKey keeps keys
 * inside; symlinks found inside are never followed (an operator placed them, not the app).
 * A `get` body holds an open file until it is read to the end or cancelled: read or cancel it.
 * @param dir Root directory; STORAGE_DIR by default.
 */
export const diskStorage = (dir: string = env.STORAGE_DIR): Storage => {
  const data = path.join(dir, "data");
  const meta = path.join(dir, "meta");
  return {
    put: async (key, body, opts = {}) => {
      assertKey(key);
      const bytes =
        typeof body === "string" || body instanceof ArrayBuffer
          ? new Uint8Array(typeof body === "string" ? new TextEncoder().encode(body) : body)
          : new Uint8Array(await new Response(body).arrayBuffer());
      // Check both trees first, so a clash never leaves a body with a stale content type.
      if (!(await usable(data, key)) || !(await usable(meta, key))) throw conflict();
      await writeFile(data, key, bytes);
      if (opts.contentType) await writeFile(meta, key, opts.contentType);
      else await removeFile(meta, key);
    },
    get: async (key) => {
      assertKey(key);
      const handle = await openFile(data, key);
      if (!handle) return null;
      const metaHandle = await openFile(meta, key);
      const contentType = metaHandle
        ? await metaHandle.readFile("utf8").finally(() => metaHandle.close())
        : undefined;
      const body = Readable.toWeb(handle.createReadStream()) as ReadableStream;
      return { body, contentType };
    },
    remove: async (key) => {
      assertKey(key);
      await removeFile(data, key);
      await removeFile(meta, key);
    },
    list: async (prefix, after) => {
      const keys = (await walk(data))
        .map((f) => path.relative(data, f).split(path.sep).join("/"))
        .filter((k) => k.startsWith(prefix) && (after === undefined || k > after))
        .sort();
      const page = keys.slice(0, PAGE);
      return { keys: page, next: keys.length > PAGE ? (page.at(-1) ?? null) : null };
    },
  };
};

/** The app's storage. */
export const storage: Storage = diskStorage();
