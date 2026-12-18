/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Notification actions: send yourself a test notification (by mail too when that kind is on), and save email settings.
 * @whererun [SERVER]
 */

"use server";

import { headers } from "next/headers";
import { NOTIFICATION_KINDS, type NotificationKind } from "@/constants/notifications";
import { currentLocale } from "@/i18n/current-locale";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { enqueue } from "@/lib/jobs/enqueue";
import { runJobs } from "@/lib/jobs/run";
import { mailLang } from "@/lib/mail/text";
import { setPrefs } from "@/lib/notifications/inbox";
import { sendTestNotification } from "@/lib/notifications/test-notification";

const caller = async () => {
  const auth = await getAuth();
  const requestHeaders = await headers();
  const actor = await actorFrom(requestHeaders, auth);
  return actor?.kind === "user" ? { actor, auth, requestHeaders } : null;
};

/** Notifies the caller with a test message (a few an hour), mailed to a confirmed address when system mail is on. */
export const sendTestNotificationAction = async (): Promise<{ ok: boolean }> => {
  const who = await caller();
  if (!who) return { ok: false };
  const db = await getDb();
  const session = await who.auth.api.getSession({ headers: who.requestHeaders });
  const lang = await mailLang(await currentLocale());
  const ok = await sendTestNotification(who.actor, {
    db,
    verified: Boolean(session?.user.emailVerified),
    // The mail goes out from a background job, so this answers without waiting for the provider.
    email: async (n) =>
      session?.user.email
        ? enqueue(
            "notification.email",
            {
              notificationId: n.id,
              to: session.user.email,
              locale: lang.locale,
              appUrl: env.APP_URL,
            },
            { db },
          )
        : false,
  });
  // Without a cron while developing, run the queue now so the mail is visible straight away.
  if (ok && env.NODE_ENV !== "production") await runJobs({ db });
  return { ok };
};

/** Saves which kinds are also emailed. */
export const savePrefsAction = async (_: unknown, form: FormData): Promise<{ ok?: boolean }> => {
  const who = await caller();
  if (!who) return {};
  const change = Object.fromEntries(
    (Object.keys(NOTIFICATION_KINDS) as NotificationKind[]).map((k) => [k, form.get(k) === "on"]),
  );
  await setPrefs(who.actor, change, { db: await getDb() });
  return { ok: true };
};
