/**
 * @file handlers.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What each kind of background job does. Add a kind here; enqueue it with enqueue(kind, payload). Handlers must be idempotent: a job runs at least once.
 * @whererun [SERVER]
 */

import { createTranslator } from "next-intl";
import { loadMessages } from "@/i18n/messages";
import { localePath, routing } from "@/i18n/routing";
import { textOf } from "@/i18n/use-text";
import { notifications } from "@/lib/db/collections/notifications";
import type { Db, Json } from "@/lib/db/types";
import { env } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import { notificationMail } from "@/lib/mail/messages";
import { sendMail } from "@/lib/mail/send";
import { mailLang } from "@/lib/mail/text";
import type { Mailer } from "@/lib/mail/types";

/** What a handler gets besides its payload. */
export type JobContext = { db: Db; now: () => Date; signal?: AbortSignal };

/** A handler: does the work, may answer a result to store. */
export type JobHandler = (payload: never, ctx: JobContext) => Promise<Json | void>;

/** Handlers by kind. */
export type JobHandlers = Record<string, JobHandler>;

/** The notification.email job's data: ids and addresses, no secrets. */
export type NotificationEmailJob = {
  notificationId: string;
  to: string;
  locale: string;
  appUrl: string;
};

/**
 * Mails one notification in the recipient's language. A notification that is gone sends nothing.
 * @param mailer The mail provider (the app's by default).
 */
export const notificationEmail =
  (mailer: Mailer = getMailer()) =>
  async (
    { notificationId, to, locale, appUrl }: NotificationEmailJob,
    { db }: JobContext,
  ): Promise<Json> => {
    const n = await db.repo(notifications).findById(notificationId);
    if (!n) return { sent: false };
    const text = textOf(
      createTranslator({ locale, messages: await loadMessages(locale) }) as never,
    );
    const url = new URL(localePath(locale, n.href ?? "/notifications"), env.APP_URL).toString();
    const sent = await sendMail(
      notificationMail(to, { text: text(n.text), url }, await mailLang(locale)),
      { mailer, db },
    );
    return { sent };
  };

/** The app's handlers. */
export const JOB_HANDLERS: JobHandlers = {
  "notification.email": ((payload: NotificationEmailJob, ctx: JobContext) =>
    notificationEmail()(payload, ctx)) as JobHandler,
};
