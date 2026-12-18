/**
 * @file email.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The change-email form: checks the new address, then hands it to better-auth, which asks the current address to confirm (or moves a never-confirmed one at once).
 * @whererun [SERVER]
 */

import { z } from "zod";
import type { Auth } from "@/lib/auth/auth";
import type { FormState } from "@/lib/auth/forms";
import { reportError } from "@/lib/observability/report-error";

const address = z.string().trim().toLowerCase().pipe(z.email());

/**
 * Starts an email change for the caller.
 * @param form `email`: the new address.
 * @param deps Auth and the caller's request headers.
 */
export const changeEmailForm = async (
  form: FormData,
  { auth, headers }: { auth: Auth; headers: Headers },
): Promise<FormState> => {
  const parsed = address.safeParse(form.get("email") ?? "");
  if (!parsed.success) return { fields: { email: "errors.fieldEmail" } };
  const session = await auth.api.getSession({ headers });
  if (!session) return { error: "errors.UNAUTHORIZED" };
  if (parsed.data === session.user.email.toLowerCase())
    return { fields: { email: "settings.email.same" } };
  try {
    await auth.api.changeEmail({
      body: { newEmail: parsed.data, callbackURL: "/settings" },
      headers,
    });
  } catch (error) {
    // An address another account uses answers the same as success: nothing says it exists.
    // The operator still hears of real failures (mail off or down).
    reportError("warn", error, { area: "account", step: "change-email" });
    return { ok: true, values: { email: parsed.data } };
  }
  return { ok: true, values: { email: parsed.data } };
};
