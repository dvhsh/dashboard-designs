/**
 * @file client.ceremony.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What the passkey helpers pass to better-auth's client and how they report back, with the client faked. A real ceremony needs a browser (client.test.ts).
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";

const passkey = vi.fn();
const add = vi.fn();
vi.mock("better-auth/client", () => ({
  createAuthClient: () => ({ signIn: { passkey }, passkey: { addPasskey: add } }),
}));
vi.mock("@better-auth/passkey/client", () => ({ passkeyClient: () => ({}) }));

const { addPasskey, autofillReady, signInWithPasskey } = await import("@/lib/auth/client");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("signInWithPasskey", () => {
  test("opens a prompt by default, and reports a cancel as a message", async () => {
    passkey.mockResolvedValueOnce({ error: { code: "AUTH_CANCELLED" } });
    expect(await signInWithPasskey()).toEqual({ error: "account.errors.passkeyCancelled" });
    expect(passkey).toHaveBeenCalledWith({ autoFill: false });
  });

  test("autofill waits for the browser's suggestion", async () => {
    passkey.mockResolvedValueOnce(undefined);
    expect(await signInWithPasskey(true)).toEqual({ error: undefined });
    expect(passkey).toHaveBeenCalledWith({ autoFill: true });
  });
});

describe("addPasskey", () => {
  test("signed in: only the label is sent", async () => {
    add.mockResolvedValue({ error: null });
    expect(await addPasskey({ name: "Laptop", signIn: true })).toEqual({ error: undefined });
    expect(add).toHaveBeenLastCalledWith({ name: "Laptop" });
    await addPasskey();
    expect(add).toHaveBeenLastCalledWith({});
  });

  test("with an enrol token, a session starts only when asked for", async () => {
    add.mockResolvedValue({ error: null });
    await addPasskey({ context: "tok" });
    expect(add).toHaveBeenLastCalledWith({ context: "tok" });
    await addPasskey({ context: "tok", signIn: true });
    expect(add).toHaveBeenLastCalledWith({ context: "tok", createSession: true });
  });
});

describe("autofillReady", () => {
  test("asks the browser, and an old one without the check is a no", async () => {
    vi.stubGlobal("window", {});
    expect(await autofillReady()).toBe(false);
    vi.stubGlobal("PublicKeyCredential", {});
    expect(await autofillReady()).toBe(false);
    vi.stubGlobal("PublicKeyCredential", { isConditionalMediationAvailable: async () => true });
    expect(await autofillReady()).toBe(true);
  });
});
