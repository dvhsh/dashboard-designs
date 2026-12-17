/**
 * @file auth.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests totpRequired: which accounts a TOTP policy forces to set up two-factor.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { totpRequired } from "@/constants/auth";

describe("totpRequired", () => {
  test("off and optional never force it", () => {
    for (const role of ["admin", "user"]) {
      expect(totpRequired(false, role)).toBe(false);
      expect(totpRequired("optional", role)).toBe(false);
    }
  });

  test("admins forces only admins", () => {
    expect(totpRequired("admins", "admin")).toBe(true);
    expect(totpRequired("admins", "user")).toBe(false);
  });

  test("required forces everyone", () => {
    expect(totpRequired("required", "admin")).toBe(true);
    expect(totpRequired("required", "user")).toBe(true);
  });
});
