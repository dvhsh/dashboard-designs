/**
 * @file scrub-secrets.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Credential scrubbing in free text and query stripping.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { scrubSecrets, stripQuery } from "@/utils/scrub-secrets";

describe("scrubSecrets", () => {
  test("masks auth scheme credentials but keeps prose", () => {
    expect(scrubSecrets("Authorization: Bearer abcdefgh1234")).toBe(
      "Authorization: Bearer [Redacted]",
    );
    expect(scrubSecrets("Basic auth failed")).toBe("Basic auth failed");
  });

  test("masks secret JSON fields and query parameters", () => {
    expect(scrubSecrets('{"password":"hunter2","user":"a"}')).toBe(
      '{"password":"[Redacted]","user":"a"}',
    );
    expect(scrubSecrets("/cb?token=abc&a=1")).toBe("/cb?token=[Redacted]&a=1");
    expect(scrubSecrets("/cb%3Fapi_key%3Dabc")).toBe("/cb%3Fapi_key%3D[Redacted]");
  });
});

describe("stripQuery", () => {
  test("drops query and fragment", () => {
    expect(stripQuery("/a?b=1#c")).toBe("/a");
    expect(stripQuery("/a#c")).toBe("/a");
    expect(stripQuery("/a")).toBe("/a");
  });
});
