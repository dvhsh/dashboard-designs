/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Records that the signed-in person confirmed their age and accepted the current terms, then opens the dashboard.
 * @whererun [SERVER]
 */

"use server";

import { headers } from "next/headers";
import { localeRedirect } from "@/i18n/redirect";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { acceptTerms } from "@/lib/legal/acceptance";
import { legalConfig } from "@/lib/legal/config";

/** Accepts the current version; refused without the age and terms box. */
export const acceptTermsAction = async (
  _: unknown,
  form: FormData,
): Promise<{ error?: string }> => {
  const config = legalConfig(env);
  const actor = await actorFrom(await headers(), await getAuth());
  if (!config || actor?.kind !== "user") return { error: "errors.UNAUTHORIZED" };
  if (form.get("acceptLegal") !== "on") return { error: "account.errors.acceptLegal" };
  await acceptTerms(actor.id, { db: await getDb(), version: config.version });
  return localeRedirect("/overview");
};
