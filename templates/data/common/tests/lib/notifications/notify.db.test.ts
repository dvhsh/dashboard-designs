/**
 * @file notify.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description notify() stores the notification, keeps each person's newest 200, emails only kinds they left on, and never fails because mail did.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test, vi } from "vitest";
import { notifications } from "@/lib/db/collections/notifications";
import type { Db } from "@/lib/db/types";
import { setPrefs } from "@/lib/notifications/inbox";
import { notify } from "@/lib/notifications/notify";
import { openTestDb } from "../../_helpers/test-db";

const T0 = Date.parse("2026-12-17T12:00:00Z");
let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const at = (ms: number) => () => new Date(T0 + ms);
const ana = { kind: "user" as const, id: "ana", role: "user" };

describe("notify", () => {
  test("stores the notification, unread, with its text intact", async () => {
    const text = "notifications.text.inviteAccepted?email=a%26b%3Dc%40x.com";
    const n = await notify(
      { userId: "ana", kind: "invite", text, href: "/settings" },
      { db, now: at(0) },
    );
    const stored = await db.repo(notifications).findById(n.id);
    expect(stored).toMatchObject({
      userId: "ana",
      kind: "invite",
      text,
      href: "/settings",
      readAt: null,
    });
  });

  test("keeps the newest N per person", async () => {
    for (let i = 0; i < 8; i++)
      await notify(
        { userId: "ana", kind: "system", text: `n${i}`, href: null },
        { db, now: at(i * 1000), keep: 5, trimEvery: 1 },
      );
    await notify({ userId: "ben", kind: "system", text: "b", href: null }, { db, now: at(0) });
    const mine = await db.repo(notifications).findMany({ where: { userId: "ana" }, limit: 200 });
    expect(mine.items).toHaveLength(5);
    expect(mine.items.some((n) => n.text === "n0")).toBe(false);
    expect(mine.items.some((n) => n.text === "n7")).toBe(true);
    expect(
      (await db.repo(notifications).findMany({ where: { userId: "ben" } })).items,
    ).toHaveLength(1);
  });

  test("emails only kinds left on, and a mail failure does not fail notify", async () => {
    const email = vi.fn(async () => {
      throw new Error("mail down");
    });
    await notify({ userId: "ana", kind: "invite", text: "x", href: null }, { db, email });
    expect(email).toHaveBeenCalledTimes(1);
    await setPrefs(ana, { invite: false }, { db });
    await notify({ userId: "ana", kind: "invite", text: "y", href: null }, { db, email });
    expect(email).toHaveBeenCalledTimes(1);
  });

  test("an email sender that throws at once does not fail notify", async () => {
    const email = () => {
      throw new Error("sync");
    };
    await expect(
      notify(
        { userId: "ana", kind: "system", text: "x", href: null },
        { db, email: email as never },
      ),
    ).resolves.toMatchObject({ text: "x" });
  });

  test.each(["//evil.example", "https://evil.example", "javascript:alert(1)", "settings"])(
    "href %s is refused: only paths inside the app",
    async (href) => {
      await expect(
        notify({ userId: "ana", kind: "system", text: "x", href }, { db }),
      ).rejects.toThrow();
    },
  );
});
