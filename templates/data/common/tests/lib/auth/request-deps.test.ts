/**
 * @file request-deps.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description signedIn reads the request's session; formDeps hands the request headers on.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

const getSession = vi.fn();
const requestHeaders = new Headers({ cookie: "a=b" });
vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));
vi.mock("@/lib/auth/auth", () => ({ getAuth: async () => ({ api: { getSession } }) }));
vi.mock("@/lib/db", () => ({ getDb: async () => ({}) }));
let verifier: ((form: FormData, headers: Headers, action: string) => Promise<boolean>) | undefined;
vi.mock("@/lib/captcha/config", () => ({ captchaVerifier: () => verifier }));

const { formDeps, signedIn } = await import("@/lib/auth/request-deps");

beforeEach(() => {
  getSession.mockReset();
  verifier = undefined;
});

describe("signedIn", () => {
  test("true with a session, false without", async () => {
    getSession.mockResolvedValueOnce({ user: { id: "u" } });
    expect(await signedIn()).toBe(true);
    getSession.mockResolvedValueOnce(null);
    expect(await signedIn()).toBe(false);
    expect(getSession).toHaveBeenCalledWith({ headers: requestHeaders });
  });
});

describe("formDeps", () => {
  test("carries this request's headers and a rate limiter", async () => {
    const deps = await formDeps();
    expect(deps.headers).toBe(requestHeaders);
    expect(deps.limiter?.hit).toBeTypeOf("function");
  });

  test("no captcha check without captcha keys", async () => {
    expect((await formDeps()).verifyCaptcha).toBeUndefined();
  });

  test("the captcha check gets this request's headers and the form's action", async () => {
    const check = vi.fn(async () => true);
    verifier = check;
    const form = new FormData();
    await (await formDeps()).verifyCaptcha?.(form, "register");
    expect(check).toHaveBeenCalledWith(form, requestHeaders, "register");
  });
});
