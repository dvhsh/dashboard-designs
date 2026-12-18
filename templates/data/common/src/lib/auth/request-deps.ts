/**
 * @file request-deps.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Real collaborators for the default pages' form handlers, mailer included.
 * @whererun [SERVER]
 */

import { headers } from "next/headers";
import { after } from "next/server";
import type { CaptchaAction } from "@/constants/captcha";
import { getAuth } from "@/lib/auth/auth";
import type { FormDeps } from "@/lib/auth/forms";
import { captchaVerifier } from "@/lib/captcha/config";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { getKv } from "@/lib/kv-store";
import { legalConfig } from "@/lib/legal/config";
import { getMailer } from "@/lib/mail";

const legalOf = (c: ReturnType<typeof legalConfig>) =>
  c ? { version: c.version, minAge: c.minAge } : null;

/** Auth, database, this request's headers and the shared rate limiter. */
export const formDeps = async (): Promise<FormDeps> => {
  const requestHeaders = await headers();
  const verify = captchaVerifier();
  return {
    auth: await getAuth(),
    db: await getDb(),
    headers: requestHeaders,
    limiter: createRateLimiter({ kv: getKv() }),
    mailer: getMailer(),
    defer: (task) => after(task),
    legal: legalOf(legalConfig(env)),
    ...(verify
      ? {
          verifyCaptcha: (form: FormData, action: CaptchaAction) =>
            verify(form, requestHeaders, action),
        }
      : {}),
  };
};

/** True when the request carries a live session. */
export const signedIn = async (): Promise<boolean> => {
  // Headers first: reading them marks the page dynamic before anything touches the database.
  const requestHeaders = await headers();
  return Boolean(await (await getAuth()).api.getSession({ headers: requestHeaders }));
};
