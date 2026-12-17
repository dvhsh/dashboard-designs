/**
 * @file schemas.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Ingest schemas cap what the browser may send.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { clientErrorSchema, vitalsSchema } from "@/lib/observability/schemas";

const vital = { metric: "CLS", rating: "good", value: 0.01 };

describe("schemas", () => {
  test("client error caps message length", () => {
    expect(clientErrorSchema.safeParse({ message: "x" }).success).toBe(true);
    expect(clientErrorSchema.safeParse({ message: "x".repeat(2001) }).success).toBe(false);
    expect(clientErrorSchema.safeParse({ message: "" }).success).toBe(false);
  });

  test("vitals: 1 to 20, known metrics, finite non-negative values", () => {
    expect(vitalsSchema.safeParse({ pathname: "/", vitals: [vital] }).success).toBe(true);
    expect(vitalsSchema.safeParse({ pathname: "/", vitals: Array(21).fill(vital) }).success).toBe(
      false,
    );
    expect(vitalsSchema.safeParse({ pathname: "/", vitals: [] }).success).toBe(false);
    expect(
      vitalsSchema.safeParse({ pathname: "/", vitals: [{ ...vital, metric: "FID" }] }).success,
    ).toBe(false);
    expect(
      vitalsSchema.safeParse({ pathname: "/", vitals: [{ ...vital, value: -1 }] }).success,
    ).toBe(false);
  });
});
