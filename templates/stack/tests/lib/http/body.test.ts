/**
 * @file body.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description JSON bodies: 415 wrong type, 413 over the cap (header or real size), 400 bad JSON or schema.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { z } from "zod";
import { parseJsonBody } from "@/lib/http/body";

const schema = z.object({ name: z.string().min(1), tags: z.array(z.string()).max(1) });
const req = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://x.test/api", {
    method: "POST",
    body,
    headers: { "content-type": "application/json", ...headers },
  });

const statusOf = async (p: ReturnType<typeof parseJsonBody>) => {
  const r = await p;
  return r.ok ? 200 : r.response.status;
};

describe("parseJsonBody", () => {
  test("returns parsed data", async () => {
    const r = await parseJsonBody(req('{"name":"a","tags":[]}'), schema);
    expect(r).toEqual({ ok: true, data: { name: "a", tags: [] } });
  });

  test("415 when not JSON", async () => {
    expect(await statusOf(parseJsonBody(req("{}", { "content-type": "text/plain" }), schema))).toBe(
      415,
    );
  });

  test("413 from Content-Length and from the real size", async () => {
    expect(await statusOf(parseJsonBody(req("{}", { "content-length": "99999" }), schema))).toBe(
      413,
    );
    expect(await statusOf(parseJsonBody(req(`{"name":"${"é".repeat(20)}"}`), schema, 30))).toBe(
      413,
    );
  });

  test("413 for a streamed body with no Content-Length, without reading it all", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++;
        controller.enqueue(new Uint8Array(1024));
      },
    });
    const request = new Request("http://x.test/api", {
      method: "POST",
      body: stream,
      headers: { "content-type": "application/json" },
      duplex: "half",
    } as RequestInit);
    expect(await statusOf(parseJsonBody(request, schema, 4096))).toBe(413);
    expect(pulled).toBeLessThan(10);
  });

  test("400 on malformed JSON", async () => {
    expect(await statusOf(parseJsonBody(req("{nope"), schema))).toBe(400);
  });

  test("400 with the first message per field", async () => {
    const r = await parseJsonBody(req('{"name":"","tags":["a","b"]}'), schema);
    if (r.ok) throw new Error("expected failure");
    const body = await r.response.json();
    expect(body.error.code).toBe("VALIDATION");
    expect(Object.keys(body.error.fields).sort()).toEqual(["name", "tags"]);
  });
});
