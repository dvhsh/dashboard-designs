/**
 * @file request-id.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Request ids: inbound ids accepted only when safe, otherwise a fresh UUID.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { newRequestId, requestIdFrom } from "@/lib/observability/request-id";

describe("requestIdFrom", () => {
  test("prefers x-request-id, then cf-ray", () => {
    expect(requestIdFrom(new Headers({ "x-request-id": "abc-1", "cf-ray": "r" }))).toBe("abc-1");
    expect(requestIdFrom({ "cf-ray": ["8a1b:LAX"] })).toBe("8a1b:LAX");
  });

  test.each(["a".repeat(129), "a\nb", "a b", "<x>", ""])("refuses %j", (id) => {
    expect(requestIdFrom({ "x-request-id": id })).toBeUndefined();
  });
});

describe("newRequestId", () => {
  test("ignores an inbound id unless trusted", () => {
    expect(newRequestId(new Headers({ "x-request-id": "abc" }))).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("keeps a safe inbound id when trusted, else makes a UUID", () => {
    expect(newRequestId(new Headers({ "x-request-id": "abc" }), true)).toBe("abc");
    expect(newRequestId(new Headers())).toMatch(/^[0-9a-f-]{36}$/);
  });
});
