/**
 * @file respond.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Error responses carry the envelope and status; no-store and header helpers.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { AppError } from "@/lib/errors";
import { errorResponse, jsonError, noStore, withHeaders } from "@/lib/http/respond";

describe("respond", () => {
  test("jsonError uses the code's status and envelope", async () => {
    const res = jsonError("NOT_FOUND");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "NOT_FOUND", message: "errors.NOT_FOUND" },
    });
  });

  test("unknown errors become a 500 with generic copy", async () => {
    const res = errorResponse(new Error("internal detail"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("internal detail");
    expect(errorResponse(new AppError("CONFLICT")).status).toBe(409);
  });

  test("noStore and withHeaders keep status and body", async () => {
    const res = noStore(withHeaders(jsonError("FORBIDDEN"), { "X-A": "1" }));
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-a")).toBe("1");
    expect((await res.json()).error.code).toBe("FORBIDDEN");
  });

  test("noStore keeps no-transform, so proxies leave an event stream alone", () => {
    const stream = new Response("", { headers: { "cache-control": "no-cache, no-transform" } });
    expect(noStore(stream).headers.get("cache-control")).toBe("no-store, no-transform");
  });
});
