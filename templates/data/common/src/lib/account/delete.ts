/**
 * @file delete.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The delete-account form: the person types "delete" (and their password when they have one); better-auth removes the account, and its beforeDelete hook refuses the last admin and purges the app's data.
 * @whererun [SERVER]
 */

import type { Auth } from "@/lib/auth/auth";
import type { FormState } from "@/lib/auth/forms";

/** The word the person types to confirm. */
export const DELETE_WORD = "delete";

const messageOf = (error: unknown): string =>
  String(
    (error as { body?: { message?: unknown }; message?: unknown })?.body?.message ??
      (error as Error)?.message ??
      "",
  );

const statusOf = (error: unknown): number =>
  Number((error as { statusCode?: unknown; status?: unknown })?.statusCode ?? 0);

/**
 * Deletes the caller's account.
 * @param form `confirm` and, for password accounts, `password`.
 * @param deps Auth and the caller's request headers.
 */
export const deleteAccountForm = async (
  form: FormData,
  { auth, headers }: { auth: Auth; headers: Headers },
): Promise<FormState> => {
  if (
    String(form.get("confirm") ?? "")
      .trim()
      .toLowerCase() !== DELETE_WORD
  )
    return { fields: { confirm: "settings.account.confirmWord" } };
  const password = String(form.get("password") ?? "");
  try {
    await auth.api.deleteUser({ body: password ? { password } : {}, headers });
  } catch (error) {
    if (messageOf(error) === "account.errors.lastAdmin")
      return { error: "account.errors.lastAdmin" };
    if (statusOf(error) === 400 || /password/i.test(messageOf(error)))
      return { fields: { password: "settings.account.wrongPassword" } };
    throw error;
  }
  return { ok: true };
};
