/**
 * @file handlers.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The notification.email job mails an existing notification in the recipient's language, and quietly does nothing for one that is gone.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/types";
import { notificationEmail } from "@/lib/jobs/handlers";
import { memoryMailer } from "@/lib/mail/memory";
import { notify } from "@/lib/notifications/notify";
import { openTestDb } from "../../_helpers/test-db";

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

test("mails the notification's text with a link", async () => {
  const mailer = memoryMailer();
  const n = await notify(
    { userId: "ana", kind: "system", text: "notifications.text.test", href: "/notifications" },
    { db },
  );
  await notificationEmail(mailer)(
    {
      notificationId: n.id,
      to: "ana@x.dev",
      locale: "en",
      appUrl: "http://localhost:3000",
    } as never,
    { db, now: () => new Date() },
  );
  expect(mailer.sent).toHaveLength(1);
  expect(mailer.sent[0]?.to).toBe("ana@x.dev");
  expect(mailer.sent[0]?.text).toContain("This is a test notification.");
  expect(mailer.sent[0]?.text).toContain("http://localhost:3000/notifications");
});

test("a notification that is gone sends nothing", async () => {
  const mailer = memoryMailer();
  await notificationEmail(mailer)(
    {
      notificationId: "gone",
      to: "ana@x.dev",
      locale: "en",
      appUrl: "http://localhost:3000",
    } as never,
    { db, now: () => new Date() },
  );
  expect(mailer.sent).toHaveLength(0);
});
