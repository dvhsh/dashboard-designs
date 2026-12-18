/**
 * @file memory-storage.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A Storage in memory for tests: reads a streamed body to the end, like the real stores, and fails the put when the stream errors.
 * @whererun [SERVER]
 */

import type { Storage } from "@/lib/storage-types";

/** A memory store plus its contents, for assertions. */
export const memoryStorage = (): Storage & {
  files: Map<string, { bytes: Uint8Array; contentType?: string; size?: number }>;
} => {
  const files = new Map<string, { bytes: Uint8Array; contentType?: string; size?: number }>();
  return {
    files,
    put: async (key, body, opts = {}) => {
      const bytes = new Uint8Array(await new Response(body).arrayBuffer());
      files.set(key, { bytes, contentType: opts.contentType, size: opts.size });
    },
    get: async (key) => {
      const file = files.get(key);
      return file
        ? { body: new Blob([file.bytes as BlobPart]).stream(), contentType: file.contentType }
        : null;
    },
    remove: async (key) => {
      files.delete(key);
    },
    list: async (prefix) => ({
      keys: [...files.keys()].filter((k) => k.startsWith(prefix)),
      next: null,
    }),
  };
};
