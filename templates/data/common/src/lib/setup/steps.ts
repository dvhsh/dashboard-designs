/**
 * @file steps.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description First-run setup steps for the overview checklist, read from the data: a step
 *   is done when the thing exists, never because someone ticked it. Steps the sign-in
 *   methods or the user's role rule out are left out.
 * @whererun [SERVER]
 */

import type { Route } from "next";
import { headers } from "next/headers";
import type { Actor } from "@/lib/auth/actor";
import { type Auth, getAuth, signInMethods } from "@/lib/auth/auth";
import { listPasskeys } from "@/lib/auth/passkeys";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { invites } from "@/lib/db/collections/invites";
import type { Db } from "@/lib/db/types";

/** One setup step. */
export type SetupStep = {
  /** Stable id. */
  id: string;
  /** What to do, as an imperative. */
  label: string;
  /** Where it is done. */
  href: Route;
  /** True when the thing exists. */
  done: boolean;
};

/**
 * Steps for one user.
 * @param actor The signed-in user.
 * @param deps Database, auth, and whether two-factor is on for this user.
 */
export const stepsFor = async (
  actor: Extract<Actor, { kind: "user" }>,
  { db, auth, totpOn }: { db: Db; auth: Auth; totpOn: boolean },
): Promise<SetupStep[]> => {
  const methods = signInMethods(auth);
  const steps: SetupStep[] = [];
  if (actor.role === "admin") {
    const sent = await db.repo(invites).findMany({ limit: 1 });
    steps.push({
      id: "invite",
      label: "Invite a teammate",
      href: "/settings",
      done: sent.items.length > 0,
    });
  }
  if (methods.passkey || methods.totp) {
    const passkeys = methods.passkey ? await listPasskeys(actor, { auth, db }) : [];
    steps.push({
      id: "security",
      label: "Secure your account",
      href: "/settings/security",
      done: passkeys.length > 0 || totpOn,
    });
  }
  return steps;
};

/** The signed-in user's setup steps. */
export const setupSteps = async (): Promise<SetupStep[]> => {
  const actor = await requirePageUser("/overview");
  const auth = await getAuth();
  const session = signInMethods(auth).totp
    ? await auth.api.getSession({ headers: await headers() })
    : null;
  return stepsFor(actor, {
    db: await getDb(),
    auth,
    totpOn: Boolean(session?.user.twoFactorEnabled),
  });
};
