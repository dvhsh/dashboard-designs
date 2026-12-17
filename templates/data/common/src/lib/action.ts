/**
 * @file action.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server action wrapper: actor, permission, zod input, and a result that never throws.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { TOTP_REQUIRED } from "@/constants/auth";
import type { Actor } from "@/lib/auth/actor";
import { getAuth } from "@/lib/auth/auth";
import { can, type Permission } from "@/lib/auth/permissions";
import { actorFrom } from "@/lib/auth/session";
import { AppError, type AppErrorCode, toErrorBody } from "@/lib/errors";
import { fieldErrors } from "@/lib/http/body";
import { reportError } from "@/lib/observability/report-error";

/** What every action returns. Forms show `error.fields` beside their inputs. */
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: AppErrorCode; message: string; fields?: Record<string, string> } };

/** What an action needs before it runs. */
export type ActionOptions<S extends z.ZodType> = {
  input: S;
  /** The permission needed, or null for any signed-in user. API keys are always refused. */
  permission: Permission | null;
  /** Who is calling; defaults to the request's session or API key. Injectable for tests. */
  actor?: () => Promise<Actor | null>;
  /** Error sink for unexpected throws. Injectable for tests. */
  report?: typeof reportError;
};

const requestActor = async (): Promise<Actor | null> => actorFrom(await headers(), await getAuth());

/**
 * Wrap a mutation. Order: actor (401), permission (403), input (400 with per-field messages),
 * then the handler. Anything thrown becomes an error result; non-AppErrors read as INTERNAL
 * and are reported.
 * In a "use server" file: `export const save = action({ input, permission }, async (data, actor) => ...)`.
 * Keep `async` on the first line: the use-server-exports rule reads it there.
 * @param options Input schema, permission and actor source.
 * @param handler The work, given parsed input and the actor.
 */
export const action =
  <S extends z.ZodType, T>(
    { input, permission, actor = requestActor, report = reportError }: ActionOptions<S>,
    handler: (data: z.output<S>, actor: Actor) => Promise<T>,
  ) =>
  async (raw: unknown): Promise<ActionResult<T>> => {
    try {
      const who = await actor();
      // API keys are for routes: an action is a person at a page.
      if (!who || who.kind === "apiKey") throw new AppError("UNAUTHORIZED");
      // The TOTP policy wants this account set up first: only /setup-2fa may act for it.
      if (who.kind === "user" && who.needsTotp) throw new AppError("FORBIDDEN", TOTP_REQUIRED);
      if (permission && !can(who, permission)) throw new AppError("FORBIDDEN");
      const parsed = input.safeParse(raw);
      if (!parsed.success) throw new AppError("VALIDATION", undefined, fieldErrors(parsed.error));
      return { ok: true, data: await handler(parsed.data, who) };
    } catch (error) {
      // redirect() and notFound() are control flow: Next must see them.
      unstable_rethrow(error);
      if (!(error instanceof AppError)) report("error", error, { kind: "action" });
      return { ok: false, error: toErrorBody(error).error };
    }
  };
