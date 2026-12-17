/**
 * @file totp-check.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Renders the dashboard page unless the TOTP policy holds this account, which goes to\n * /setup-2fa instead. Actions and routes refuse such an account on their own.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";

/** Reads the request: put it inside a Suspense boundary. */
export const TotpCheck = async ({ children }: { children: ReactNode }) => {
  const actor = await actorFrom(await headers(), await getAuth());
  if (actor?.kind === "user" && actor.needsTotp) redirect("/setup-2fa");
  return children;
};
