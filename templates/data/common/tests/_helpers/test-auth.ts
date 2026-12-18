/**
 * @file test-auth.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description An in-memory auth instance and a sign-up helper that returns the session cookie.
 * @whererun [SERVER]
 */

import { memoryAdapter } from "better-auth/adapters/memory";
import { type Auth, type AuthConfig, createAuth } from "@/lib/auth/auth";
import { memoryKv } from "@/lib/kv";
import { memoryMailer } from "@/lib/mail/memory";

/**
 * A fresh auth instance on better-auth's memory adapter. Mail goes to a memory mailer (pass your
 * own to read it); sends are awaited. Every method is on (TOTP optional) whatever SIGN_IN says,
 * so the suite passes under every switch; pass `signIn` to test one setting.
 * @param overrides Config to change, such as `mailer` or `requireVerification`.
 */
export const testAuth = (overrides: Partial<AuthConfig> = {}): Auth =>
  createAuth({
    database: memoryAdapter({
      user: [],
      session: [],
      account: [],
      verification: [],
      apikey: [],
      passkey: [],
      twoFactor: [],
      organization: [],
      member: [],
      invitation: [],
    }),
    secret: "test-secret-test-secret-test-secret-00",
    baseURL: "http://localhost:3000",
    kv: memoryKv(),
    mailer: memoryMailer(),
    signIn: { password: true, passkey: true, magicLink: true, totp: "optional" },
    ...overrides,
  });

/**
 * Sign a new user up and return request headers carrying their session cookie.
 * @param auth Auth instance.
 * @param email Unique per test.
 * @param role Role to give the user afterwards.
 */
export const signUp = async (
  auth: Auth,
  email: string,
  role?: string,
): Promise<{ headers: Headers; userId: string }> => {
  // Public sign-up is off (registerAccount makes accounts): create, then sign in for a cookie.
  const body = { email, password: "correct horse battery" };
  await auth.api.createUser({ body: { ...body, name: "Test", role: (role ?? "user") as "user" } });
  const { headers, response } = await auth.api.signInEmail({ body, returnHeaders: true });
  const cookie = headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  return { headers: new Headers({ cookie }), userId: response.user.id };
};
