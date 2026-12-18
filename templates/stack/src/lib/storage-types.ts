/**
 * @file storage-types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The file storage seam: the Storage type and key validation. Each deploy target supplies storage.ts.
 * @whererun [SERVER]
 */

import { AppError } from "@/lib/errors";

/** Longest key, in UTF-8 bytes. */
export const MAX_KEY_BYTES = 512;

/** A stored file. */
export type StoredFile = { body: ReadableStream; contentType?: string };

/** One page of keys. `next` is an opaque cursor for the following page, or null at the end. */
export type KeyPage = { keys: string[]; next: string | null };

/** File storage: local disk on Coolify, R2 on Cloudflare. Keys go through assertKey. */
export type Storage = {
  put: (
    key: string,
    body: ArrayBuffer | ReadableStream | string,
    /** `size`: the body's exact length, which R2 needs for a stream. */
    opts?: { contentType?: string; size?: number },
  ) => Promise<void>;
  get: (key: string) => Promise<StoredFile | null>;
  remove: (key: string) => Promise<void>;
  list: (prefix: string, after?: string) => Promise<KeyPage>;
};

const BAD = (): AppError => new AppError("VALIDATION", "errors.fileName");

/**
 * A key safe on disk and in a bucket: relative, `/`-separated, no empty, `.` or `..` segments,
 * no backslash or NUL, at most 512 bytes. Checked before any store sees it.
 * @param key Untrusted key.
 * @returns The key unchanged.
 * @throws AppError VALIDATION.
 */
export const assertKey = (key: unknown): string => {
  if (typeof key !== "string" || key.length === 0) throw BAD();
  if (new TextEncoder().encode(key).length > MAX_KEY_BYTES) throw BAD();
  if (/[\0\\]/.test(key)) throw BAD();
  if (key.split("/").some((part) => part === "" || part === "." || part === "..")) throw BAD();
  return key;
};
