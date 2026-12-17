/**
 * @file sign-in-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of sign-in: the session check and ?next=.
 * @whererun [SERVER]
 */

import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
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
  if (await signedIn()) redirect("/overview");
  const { next, notice } = await searchParams;
  const message = typeof notice === "string" ? NOTICES[notice] : undefined;
  return (
    <>
      {message ? <p>{message}</p> : null}
      <SignInForm next={safeNext(typeof next === "string" ? next : "/overview")} />
    </>
  );
};
