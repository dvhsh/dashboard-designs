/**
 * @file record-schema.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The import schema takes real money amounts and strict ISO dates, and nothing that merely parses by accident.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { RECORD_IMPORT_SCHEMA } from "@/lib/sample/record-schema";

const row = (over: Record<string, string>) =>
  RECORD_IMPORT_SCHEMA.safeParse({ title: "A", kind: "Invoice", amount: "1", ...over });

describe("RECORD_IMPORT_SCHEMA", () => {
  test.each(["19.99", "0.29", "1.15", "-4.35", "12"])("amount %s is taken", (amount) => {
    expect(row({ amount }).success).toBe(true);
  });

  test.each(["1.234", " ", "0x10", "1e3", "abc"])("amount %s is refused", (amount) => {
    expect(row({ amount }).success).toBe(false);
  });

  test("an ISO date is midnight UTC that day; anything else is refused", () => {
    expect(row({ createdAt: "2026-12-17" }).data?.createdAt).toBe("2026-12-17T00:00:00.000Z");
    expect(row({ createdAt: "2026-12-17T10:00:00Z" }).data?.createdAt).toBe(
      "2026-12-17T10:00:00.000Z",
    );
    for (const createdAt of ["1", "12/17/2026", "2026-12-17 10:00"])
      expect(row({ createdAt }).success).toBe(false);
  });
});
