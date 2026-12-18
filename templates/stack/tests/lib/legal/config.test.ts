/**
 * @file config.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Legal mode is off unless asked for; on, it needs the company and contact, and fills the rest with defaults; pages exist only while it is on.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { legalConfig, legalPage } from "@/lib/legal/config";

const on = { LEGAL: true, LEGAL_COMPANY: "Acme Ltd", LEGAL_CONTACT: "legal@acme.test" };

describe("legalConfig", () => {
  test("off by default", () => {
    expect(legalConfig({})).toBeNull();
  });

  test("on, with defaults", () => {
    expect(legalConfig(on)).toEqual({
      company: "Acme Ltd",
      contact: "legal@acme.test",
      dmcaContact: "legal@acme.test",
      address: null,
      minAge: 13,
      refunds: false,
      refundDays: 14,
      version: "2026-01-01",
    });
  });

  test("on without a company or contact is refused, naming what is missing", () => {
    expect(() => legalConfig({ LEGAL: true, LEGAL_CONTACT: "x@y.z" })).toThrow(/LEGAL_COMPANY/);
    expect(() => legalConfig({ LEGAL: true, LEGAL_COMPANY: "A" })).toThrow(/LEGAL_CONTACT/);
  });
});

describe("legalPage", () => {
  test("nothing while off; refunds only when charging", () => {
    expect(legalPage("terms", null)).toBeNull();
    const config = legalConfig(on);
    expect(legalPage("terms", config)).toBe("terms");
    expect(legalPage("refunds", config)).toBeNull();
    expect(legalPage("refunds", legalConfig({ ...on, LEGAL_REFUNDS: true }))).toBe("refunds");
    expect(legalPage("nope", config)).toBeNull();
  });
});
