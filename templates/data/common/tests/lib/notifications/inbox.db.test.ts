/**
 * @file inbox.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The inbox reads and clears only the caller's notifications, newest first, with an unread count that follows; email settings round-trip with defaults.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import type { Db } from "@/lib/db/types";
import {
  getPrefs,
  listNotifications,
  markRead,
  setPrefs,
  unreadCount,
} from "@/lib/notifications/inbox";
import { notify } from "@/lib/notifications/notify";
import { openTestDb } from "../../_helpers/test-db";

const ana: Actor = { kind: "user", id: "ana", role: "user" };
const ben: Actor = { kind: "user", id: "ben", role: "user" };
const T0 = Date.parse("2026-12-17T12:00:00Z");

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const send = (userId: string, text: string, ms: number) =>
  notify({ userId, kind: "system", text, href: null }, { db, now: () => new Date(T0 + ms) });

describe("inbox", () => {
  test("lists only the caller's, newest first, in pages", async () => {
    for (let i = 0; i < 3; i++) await send("ana", `a${i}`, i * 1000);
    await send("ben", "b", 5000);
    const page = await listNotifications(ana, { db }, { limit: 2 });
    expect(page.items.map((n) => n.text)).toEqual(["a2", "a1"]);
    const rest = await listNotifications(ana, { db }, { limit: 2, after: page.next ?? undefined });
    expect(rest.items.map((n) => n.text)).toEqual(["a0"]);
    expect(rest.next).toBeNull();
  });

  test("marking read touches only the caller's, and the count follows", async () => {
    const mine = await send("ana", "a", 0);
    const theirs = await send("ben", "b", 0);
    await markRead(ana, [theirs.id], { db });
    expect(await unreadCount(ben, { db })).toBe(1);
    await markRead(ana, [mine.id], { db });
    expect(await unreadCount(ana, { db })).toBe(0);
    await send("ana", "c", 1);
    await send("ben", "d", 1);
    await markRead(ana, "all", { db });
    expect(await unreadCount(ana, { db })).toBe(0);
    expect(await unreadCount(ben, { db })).toBe(2);
  });

  test("someone with no notifications has a count of 0", async () => {
    expect(await unreadCount({ kind: "user", id: "gone", role: "user" }, { db })).toBe(0);
  });

  test("email settings default on and round-trip", async () => {
    expect(await getPrefs(ana, { db })).toEqual({ invite: true, system: true });
    await setPrefs(ana, { system: false }, { db });
    expect(await getPrefs(ana, { db })).toEqual({ invite: true, system: false });
    expect(await getPrefs(ben, { db })).toEqual({ invite: true, system: true });
  });

  test("a cursor that no longer exists ends the list instead of starting over", async () => {
    await send("ana", "a", 0);
    expect(await listNotifications(ana, { db }, { after: "gone" })).toEqual({
      items: [],
      next: null,
    });
  });
});
