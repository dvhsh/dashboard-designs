/**
 * @file storage.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description R2 storage: maps put, get, remove and list onto the bucket binding.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { type BucketLike, r2Storage } from "@/lib/storage";

const fakeBucket = () => {
  const data = new Map<string, { body: string; contentType?: string }>();
  const bucket: BucketLike = {
    put: async (key, body, opts) => {
      data.set(key, { body: String(body), contentType: opts?.httpMetadata?.contentType });
    },
    get: async (key) => {
      const hit = data.get(key);
      return hit
        ? {
            body: new Response(hit.body).body as ReadableStream,
            httpMetadata: { contentType: hit.contentType },
          }
        : null;
    },
    delete: async (key) => {
      data.delete(key);
    },
    list: async ({ prefix, cursor, limit }) => {
      const keys = [...data.keys()].filter((k) => k.startsWith(prefix ?? "")).sort();
      const start = cursor ? Number(cursor) : 0;
      const page = keys.slice(start, start + (limit ?? 1000));
      const truncated = start + page.length < keys.length;
      return {
        objects: page.map((key) => ({ key })),
        truncated,
        ...(truncated ? { cursor: String(start + page.length) } : {}),
      };
    },
  };
  return { bucket, data };
};

describe("r2Storage", () => {
  test("round trip with content type", async () => {
    const { bucket } = fakeBucket();
    const s = r2Storage(() => bucket);
    await s.put("a.txt", "hi", { contentType: "text/plain" });
    const got = await s.get("a.txt");
    expect(got?.contentType).toBe("text/plain");
    expect(await new Response(got?.body).text()).toBe("hi");
    await s.remove("a.txt");
    expect(await s.get("a.txt")).toBeNull();
  });

  test("list passes the cursor through and returns the next one", async () => {
    const { bucket } = fakeBucket();
    const s = r2Storage(() => bucket, 2);
    for (const k of ["p/a", "p/b", "p/c"]) await s.put(k, "x");
    const first = await s.list("p/");
    expect(first).toEqual({ keys: ["p/a", "p/b"], next: "2" });
    expect(await s.list("p/", first.next ?? undefined)).toEqual({ keys: ["p/c"], next: null });
  });

  test("a bad key is refused before the bucket", async () => {
    const { bucket, data } = fakeBucket();
    await expect(r2Storage(() => bucket).put("/x", "x")).rejects.toMatchObject({
      code: "VALIDATION",
    });
    expect(data.size).toBe(0);
  });

  test("a stream goes to R2 with its length known, as R2 requires", async () => {
    // Workers' FixedLengthStream: its readable side is a stream R2 knows the length of.
    const known = new Set<ReadableStream>();
    class FixedLengthStream extends TransformStream {
      constructor(readonly length: number) {
        super();
        known.add(this.readable);
      }
    }
    vi.stubGlobal("FixedLengthStream", FixedLengthStream);
    const seen: unknown[] = [];
    const bucket = {
      ...fakeBucket().bucket,
      put: async (_key: string, body: unknown) => {
        if (body instanceof ReadableStream && !known.has(body))
          throw new TypeError("Provided readable stream must have a known length");
        seen.push(body);
      },
    } as BucketLike;
    const stream = new Response("hello").body as ReadableStream;
    await r2Storage(() => bucket).put("a.bin", stream, { size: 5 });
    expect(seen).toHaveLength(1);
    vi.unstubAllGlobals();
  });
});
