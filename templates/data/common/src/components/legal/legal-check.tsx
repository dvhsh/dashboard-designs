/**
 * @file legal-check.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description In legal mode, a signed-in person who has not accepted the current terms goes to /legal/accept before any dashboard page.
 * @whererun [SERVER]
 */

import type { ReactNode } from "react";
import { localeRedirect } from "@/i18n/redirect";
import { requestActor } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { needsAcceptance } from "@/lib/legal/acceptance";
import { legalConfig } from "@/lib/legal/config";

/** Reads the request: put it inside a Suspense boundary. */
export const LegalCheck = async ({ children }: { children: ReactNode }) => {
  const config = legalConfig(env);
  if (!config) return children;
  const actor = await requestActor();
  if (
    actor?.kind === "user" &&
    (await needsAcceptance(actor.id, { db: await getDb(), version: config.version }))
  )
    await localeRedirect("/legal/accept");
  return children;
};
