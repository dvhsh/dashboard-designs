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
import { getText } from "@/i18n/get-text";
import { getAuth } from "@/lib/auth/auth";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import { notificationMail } from "@/lib/mail/messages";
import { sendMail } from "@/lib/mail/send";
import { mailLang } from "@/lib/mail/text";
import { setPrefs } from "@/lib/notifications/inbox";
import { notify } from "@/lib/notifications/notify";

const caller = async () => {
  const auth = await getAuth();
  const requestHeaders = await headers();
  const actor = await actorFrom(requestHeaders, auth);
  return actor?.kind === "user" ? { actor, auth, requestHeaders } : null;
};

/** Notifies the caller with a test message, mailed when their system notifications are on. */
export const sendTestNotificationAction = async (): Promise<{ ok: boolean }> => {
  const who = await caller();
  if (!who) return { ok: false };
  const db = await getDb();
  const session = await who.auth.api.getSession({ headers: who.requestHeaders });
  const text = await getText();
  const lang = await mailLang(await currentLocale());
  await notify(
    {
      userId: who.actor.id,
      kind: "system",
      text: "notifications.text.test",
      href: "/notifications",
    },
    {
      db,
      email: async (n) =>
        session?.user.email
          ? sendMail(
              notificationMail(
                session.user.email,
                {
                  text: text(n.text),
                  url: new URL(n.href ?? "/notifications", env.APP_URL).toString(),
                },
                lang,
              ),
              { mailer: getMailer(), db },
            )
          : false,
    },
  );
  return { ok: true };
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
