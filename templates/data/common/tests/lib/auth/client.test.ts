/**
 * @file client.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sentences a failed passkey ceremony shows. The ceremonies themselves need a
 * real browser: see the dashboard-auth-methods skill's Check.
 * @whererun [CLIENT]
 */

import { describe, expect, test } from "vitest";
import { autofillReady, passkeyMessage } from "@/lib/auth/client";
import { english } from "../../_helpers/i18n";

describe("passkeyMessage", () => {
  test("success shows nothing", () => {
    expect(passkeyMessage(null)).toBeUndefined();
  });

  test("a cancel reads as a cancel, not a failure", () => {
    expect(english()(passkeyMessage({ code: "AUTH_CANCELLED" }))).toMatch(/cancelled/);
    expect(english()(passkeyMessage({ code: "ERROR_CEREMONY_ABORTED" }))).toMatch(/cancelled/);
  });

  test("a second passkey on the same device, and anything else", () => {
    expect(
      english()(passkeyMessage({ code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" })),
    ).toMatch(/already has a passkey/);
    expect(passkeyMessage({ code: "WHATEVER", message: "raw text" })).not.toMatch(/raw text/);
  });
});

describe("autofillReady", () => {
  test("is false where WebAuthn does not exist", async () => {
    expect(await autofillReady()).toBe(false);
  });
});
