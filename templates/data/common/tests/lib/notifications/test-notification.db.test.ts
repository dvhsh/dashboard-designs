/**
 * @file test-notification.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The test notification is limited to a few an hour, and is mailed only to a confirmed address.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { Db } from "@/lib/db/types";
import { sendTestNotification } from "@/lib/notifications/test-notification";
import { openTestDb } from "../../_helpers/test-db";

const ana: Actor = { kind: "user", id: "ana", role: "user" };
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

describe("sendTestNotification", () => {
  test("three an hour, then refused", async () => {
    const email = vi.fn(async () => true);
    for (let i = 0; i < 3; i++)
      expect(await sendTestNotification(ana, { db, email, verified: true })).toBe(true);
    expect(await sendTestNotification(ana, { db, email, verified: true })).toBe(false);
    expect(email).toHaveBeenCalledTimes(3);
  });

  test("an unconfirmed address gets no mail", async () => {
    const email = vi.fn(async () => true);
    expect(await sendTestNotification(ana, { db, email, verified: false })).toBe(true);
    expect(email).not.toHaveBeenCalled();
  });
});
