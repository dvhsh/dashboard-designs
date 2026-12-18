/**
 * @file email.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Changing email: a bad or unchanged address is refused; an unconfirmed address moves at once; a confirmed one waits for the old address to approve.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import { changeEmailForm } from "@/lib/account/email";
import type { Auth } from "@/lib/auth/auth";
import { memoryMailer } from "@/lib/mail/memory";
import { signUp, testAuth } from "../../_helpers/test-auth";

let auth: Auth;
let mailer: ReturnType<typeof memoryMailer>;
beforeEach(() => {
  mailer = memoryMailer();
  auth = testAuth({ mailer });
});

const form = (email: string) => {
  const data = new FormData();
  data.append("email", email);
  return data;
};

describe("changeEmailForm", () => {
  test("a bad address or the same one is refused", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    expect(
      (await changeEmailForm(form("nope"), { auth, headers: ana.headers })).fields?.email,
    ).toBeDefined();
    expect(
      (await changeEmailForm(form("ANA@x.dev"), { auth, headers: ana.headers })).fields?.email,
    ).toBeDefined();
  });

  test("an unconfirmed address moves at once", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    expect((await changeEmailForm(form("ana2@x.dev"), { auth, headers: ana.headers })).ok).toBe(
      true,
    );
    expect((await auth.api.getSession({ headers: ana.headers }))?.user.email).toBe("ana2@x.dev");
  });

  test("a confirmed address stays until the old address approves", async () => {
    const ana = await signUp(auth, "ana@x.dev");
    const ctx = await auth.$context;
    await ctx.internalAdapter.updateUser(ana.userId, { emailVerified: true });
    expect((await changeEmailForm(form("ana2@x.dev"), { auth, headers: ana.headers })).ok).toBe(
      true,
    );
    expect((await auth.api.getSession({ headers: ana.headers }))?.user.email).toBe("ana@x.dev");
    expect(
      mailer.sent.some(
        (m) => m.to === "ana@x.dev" && m.subject === "Confirm the change of your email address",
      ),
    ).toBe(true);
  });
});
