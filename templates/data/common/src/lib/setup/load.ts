/**
 * @file load.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Setup steps read from the data: a step is done when the thing exists, never
 *   because someone ticked it. Steps the sign-in methods or the user's role rule out are left
 *   out. Served by GET /api/setup-steps.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import { type Auth, getAuth, signInMethods } from "@/lib/auth/auth";
import { listPasskeys } from "@/lib/auth/passkeys";
import { getDb } from "@/lib/db";
import { invites } from "@/lib/db/collections/invites";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { defineRoute, type RouteDeps } from "@/lib/http/define-route";
import type { SetupStep } from "@/lib/setup/steps";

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
      label: "shell.setup.steps.invite",
      href: "/settings",
      done: sent.items.length > 0,
    });
  }
  if (methods.passkey || methods.totp) {
    const passkeys = methods.passkey ? await listPasskeys(actor, { auth, db }) : [];
    steps.push({
      id: "security",
      label: "shell.setup.steps.secure",
      href: "/settings/security",
      done: passkeys.length > 0 || totpOn,
    });
  }
  return steps;
};

/**
 * GET /api/setup-steps: `{ steps }` for the signed-in user.
 * @param deps defineRoute overrides for tests.
 */
export const setupStepsRoute = (deps?: RouteDeps) =>
  defineRoute(
    { auth: "user", name: "setup.steps" },
    async ({ actor, request }) => {
      if (actor?.kind !== "user") throw new AppError("UNAUTHORIZED");
      const auth = await getAuth();
      const session = signInMethods(auth).totp
        ? await auth.api.getSession({ headers: request.headers })
        : null;
      const totpOn = Boolean(session?.user.twoFactorEnabled);
      return { steps: await stepsFor(actor, { db: await getDb(), auth, totpOn }) };
    },
    deps,
  );
