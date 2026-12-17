/**
 * @file storage.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description File storage on Cloudflare: the R2 bucket bound as BUCKET.
 * @whererun [SERVER]
 */

import { bindings } from "@/lib/cloudflare/env";
import { assertKey, type Storage } from "@/lib/storage-types";

/** The part of an R2Bucket binding this adapter uses. */
export type BucketLike = {
  put: (
    key: string,
    body: ArrayBuffer | ReadableStream | string,
    opts?: { httpMetadata?: { contentType?: string } },
  ) => Promise<unknown>;
  get: (
    key: string,
  ) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
  delete: (key: string) => Promise<void>;
  list: (opts: { prefix?: string; cursor?: string; limit?: number }) => Promise<{
    objects: { key: string }[];
    truncated: boolean;
    cursor?: string;
  }>;
};

/**
 * Storage on R2. `list` pages with R2's own cursor.
 * @param bucket The BUCKET binding, resolved per call.
 * @param pageSize Keys per list page.
 */
export const r2Storage = (bucket: () => BucketLike, pageSize = 1000): Storage => ({
  put: async (key, body, opts = {}) => {
    await bucket().put(
      assertKey(key),
      body,
      opts.contentType ? { httpMetadata: { contentType: opts.contentType } } : undefined,
    );
  },
  get: async (key) => {
    const object = await bucket().get(assertKey(key));
    return object ? { body: object.body, contentType: object.httpMetadata?.contentType } : null;
  },
  remove: (key) => bucket().delete(assertKey(key)),
  list: async (prefix, after) => {
    const page = await bucket().list({ prefix, cursor: after, limit: pageSize });
    return {
      keys: page.objects.map((o) => o.key),
      next: page.truncated ? (page.cursor ?? null) : null,
    };
  },
});

/** The app's storage: the Worker's BUCKET binding. */
export const storage: Storage = r2Storage(
  () => (bindings() as unknown as { BUCKET: BucketLike }).BUCKET,
);
