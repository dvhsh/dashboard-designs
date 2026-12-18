/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Records that the signed-in person accepted the current terms.
 * @whererun [SERVER]
 */

"use server";

import { headers } from "next/headers";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { acceptTerms } from "@/lib/legal/acceptance";
import { legalConfig } from "@/lib/legal/config";

/** Accepts the current version; nothing when signed out or legal mode is off. */
export const acceptTermsAction = async (): Promise<void> => {
  const config = legalConfig(env);
  const actor = await actorFrom(await headers(), await getAuth());
  if (!config || actor?.kind !== "user") return;
  await acceptTerms(actor.id, { db: await getDb(), version: config.version });
};
