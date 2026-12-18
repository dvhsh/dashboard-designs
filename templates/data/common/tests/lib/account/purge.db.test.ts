/**
 * @file purge.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Deleting an account takes everything the app keeps for that person, files included, and nobody else's.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import { purgeAccountData } from "@/lib/account/purge";
import { invites } from "@/lib/db/collections/invites";
import { legalAcceptances } from "@/lib/db/collections/legal";
import { notificationPrefs, notifications } from "@/lib/db/collections/notifications";
import { passkeyEnrolments } from "@/lib/db/collections/passkey-enrolments";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { acceptTerms } from "@/lib/legal/acceptance";
import { setPrefs } from "@/lib/notifications/inbox";
import { notify } from "@/lib/notifications/notify";
import { startUpload } from "@/lib/uploads/start";
import { memoryStorage } from "../../_helpers/memory-storage";
import { openTestDb } from "../../_helpers/test-db";

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const who = (id: string) => ({ kind: "user" as const, id, role: "user" });

test("the person's uploads (and bytes), notifications, settings and open invites go; others stay", async () => {
  const storage = memoryStorage();
  for (const id of ["ana", "ben"]) {
    const { id: up } = await startUpload(
      { kind: "avatar", name: "p.png", size: 5, type: "image/png" },
      who(id),
      { db },
    );
    await storage.put(`u/${id}/${up}`, "x");
    await notify({ userId: id, kind: "system", text: "n", href: null }, { db });
    await setPrefs(who(id), { system: false }, { db });
    await db.repo(invites).insert({
      tokenHash: `h-${id}`,
      email: null,
      role: "user",
      createdBy: id,
      createdAt: "2026-12-17T00:00:00Z",
      expiresAt: "2026-12-24T00:00:00Z",
      usedAt: null,
      usedBy: null,
      revokedAt: null,
    } as never);
  }
  await acceptTerms("ana", { db, version: "2026-01-01" });
  await acceptTerms("ben", { db, version: "2026-01-01" });
  await purgeAccountData("ana", { db, storage });
  expect(await db.repo(legalAcceptances).findById("ana")).toBeNull();
  expect(await db.repo(legalAcceptances).findById("ben")).not.toBeNull();
  const left = async (c: Parameters<Db["repo"]>[0], field: string) =>
    (await db.repo(c).findMany({ limit: 200 })).items.map(
      (r) => (r as Record<string, unknown>)[field],
    );
  expect(await left(uploads, "userId")).toEqual(["ben"]);
  expect(await left(notifications, "userId")).toEqual(["ben"]);
  expect(await left(notificationPrefs, "id")).toEqual(["ben"]);
  expect(await left(invites, "createdBy")).toEqual(["ben"]);
  expect([...storage.files.keys()].every((k) => k.startsWith("u/ben/"))).toBe(true);
});

test("open passkey enrolments go with the person", async () => {
  await db
    .repo(passkeyEnrolments)
    .insert({
      userId: "ana",
      tokenHash: "h1",
      expiresAt: "2099-01-01T00:00:00Z",
      usedAt: null,
    } as never);
  await purgeAccountData("ana", { db, storage: memoryStorage() });
  expect((await db.repo(passkeyEnrolments).findMany({ where: { userId: "ana" } })).items).toEqual(
    [],
  );
});
