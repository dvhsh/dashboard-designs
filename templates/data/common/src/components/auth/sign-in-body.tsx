/**
 * @file sign-in-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of sign-in: the session check and ?next=.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { MagicLinkForm } from "@/components/auth/magic-link-form";
import { PasskeySignIn } from "@/components/auth/passkey-sign-in";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Field } from "@/components/shared/field";
import { SIGN_IN } from "@/constants/auth";
import { localeRedirect } from "@/i18n/redirect";
import { signedIn } from "@/lib/auth/request-deps";
import { safeNext } from "@/utils/safe-next";

/** Search params as Next passes them. */
export type Search = Record<string, string | string[] | undefined>;

const NOTICES: Record<string, string> = {
  reset: "Password changed. Sign in with the new one.",
  verify: "Check your email: we sent a link to confirm your account.",
};

/** The request-time part: the session check, `?next=` and a `?notice=` from a redirect. */
export const SignInBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = await getTranslations("auth");
  if (await signedIn()) await localeRedirect("/overview");
  const { next, notice } = await searchParams;
  const message = typeof notice === "string" ? NOTICES[notice] : undefined;
  const target = safeNext(typeof next === "string" ? next : "/overview");
  return (
    <>
      {message ? <p>{message}</p> : null}
      {SIGN_IN.password ? <SignInForm next={target} /> : null}
      {SIGN_IN.passkey && !SIGN_IN.password && !SIGN_IN.magicLink ? (
        // Only for autofill: the browser lists saved passkeys under this field.
        <Field name="email" label={t("form.email")} type="email" autoComplete="username webauthn" />
      ) : null}
      {SIGN_IN.passkey ? <PasskeySignIn next={target} /> : null}
      {SIGN_IN.magicLink ? <MagicLinkForm /> : null}
    </>
  );
};
