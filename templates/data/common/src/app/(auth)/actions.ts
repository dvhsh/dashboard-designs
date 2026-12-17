/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server actions behind the sign-in, register and invite forms.
 * @whererun [SERVER]
 */
"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { type FormState, registerForm, signInForm } from "@/lib/auth/forms";
import { formDeps } from "@/lib/auth/request-deps";
import { safeNext } from "@/utils/safe-next";

/** Sign in, then go to `next` (same-site only) or the overview. */
export const signInAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const state = await signInForm(form, await formDeps());
  if (state.ok) redirect(safeNext(String(form.get("next") ?? "")) as Route);
  return state;
};

/** Make the account, sign in, go to the overview. */
export const registerAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const state = await registerForm(form, await formDeps());
  if (state.signIn) redirect("/sign-in");
  if (state.ok) redirect("/overview");
  return state;
};
