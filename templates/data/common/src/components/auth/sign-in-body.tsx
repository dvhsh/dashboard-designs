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

/** The request-time part: the session check and `?next=`. */
export const SignInBody = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  if (await signedIn()) redirect("/overview");
  const { next } = await searchParams;
  return <SignInForm next={safeNext(typeof next === "string" ? next : "/overview")} />;
};
