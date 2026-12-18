/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server actions behind the sign-in, register, invite, forgot and reset password,
 * sign-in link and two-factor code forms.
 * @whererun [SERVER]
 */
"use server";

import { localeRedirect } from "@/i18n/redirect";
import {
  type FormState,
  forgotPasswordForm,
  lostPasskeyForm,
  magicLinkForm,
  registerForm,
  resetPasswordForm,
  signInForm,
  verifyTotpForm,
} from "@/lib/auth/forms";
import { formDeps } from "@/lib/auth/request-deps";
import { safeNext } from "@/utils/safe-next";

/** Sign in, then go to `next` (same-site only) or the overview. */
export const signInAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const state = await signInForm(form, await formDeps());
  const next = safeNext(String(form.get("next") ?? ""));
  if (state.twoFactor) await localeRedirect(`/verify-2fa?next=${encodeURIComponent(next)}`);
  if (state.ok) await localeRedirect(next);
  return state;
};

/** Make the account, sign in, go to the overview. */
export const registerAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const state = await registerForm(form, await formDeps());
  // Passwords off: the form stays to run the passkey ceremony with the enrol token.
  if (state.enrol) return state;
  if (state.verify) await localeRedirect("/sign-in?notice=verify");
  if (state.signIn) await localeRedirect("/sign-in");
  if (state.ok) await localeRedirect("/overview");
  return state;
};

/** Ask for a reset link; the form then shows the same message for every email. */
export const forgotPasswordAction = async (_: FormState, form: FormData): Promise<FormState> =>
  forgotPasswordForm(form, await formDeps());

/** Set the new password, then sign in with it. */
export const resetPasswordAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const state = await resetPasswordForm(form, await formDeps());
  if (state.ok) await localeRedirect("/sign-in?notice=reset");
  return state;
};

/** Ask for a link to add a passkey; the answer is the same for every email. */
export const lostPasskeyAction = async (_: FormState, form: FormData): Promise<FormState> =>
  lostPasskeyForm(form, await formDeps());

/** Ask for a sign-in link; the answer is the same for every email. */
export const magicLinkAction = async (_: FormState, form: FormData): Promise<FormState> =>
  magicLinkForm(form, await formDeps());

/** Answer the two-factor challenge, then go to `next` (same-site only). */
export const verifyTotpAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const state = await verifyTotpForm(form, await formDeps());
  if (state.ok) await localeRedirect(safeNext(String(form.get("next") ?? "")));
  return state;
};
