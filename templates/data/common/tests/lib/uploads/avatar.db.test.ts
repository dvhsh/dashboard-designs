/**
 * @file avatar.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Setting a profile picture takes only the caller's own finished avatar upload, and points the account's image at it.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test, vi } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { setAvatar } from "@/lib/uploads/avatar";
import { startUpload } from "@/lib/uploads/start";
import { memoryStorage } from "../../_helpers/memory-storage";
import { openTestDb } from "../../_helpers/test-db";

const ana: Actor = { kind: "user", id: "ana", role: "user" };

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const make = async (kind: "avatar" | "attachment") => {
  const type = kind === "avatar" ? "image/png" : "text/plain";
  const { id } = await startUpload({ kind, name: "f", size: 5, type }, ana, { db });
  await db.repo(uploads).update(id, { status: "ready" });
  return id;
};

const form = (id: string) => {
  const data = new FormData();
  data.append("avatar", id);
  return data;
};

test("an attachment cannot become the profile picture", async () => {
  const setImage = vi.fn();
  const state = await setAvatar(form(await make("attachment")), ana, {
    db,
    storage: memoryStorage(),
    setImage,
  });
  expect(state.fields?.avatar).toBe("settings.avatar.required");
  expect(setImage).not.toHaveBeenCalled();
});

test("the caller's finished avatar becomes the image", async () => {
  const setImage = vi.fn(async () => {});
  const id = await make("avatar");
  const state = await setAvatar(form(id), ana, { db, storage: memoryStorage(), setImage });
  expect(state.ok).toBe(true);
  expect(setImage).toHaveBeenCalledWith(`/api/uploads/${id}`);
});

test("a new picture marks its upload used and removes the old one", async () => {
  const storage = memoryStorage();
  const setImage = vi.fn(async () => {});
  const first = await make("avatar");
  await setAvatar(form(first), ana, { db, storage, setImage });
  await storage.put(`u/ana/${first}`, "x");
  const second = await make("avatar");
  await setAvatar(form(second), ana, { db, storage, setImage });
  expect(await db.repo(uploads).findById(first)).toBeNull();
  expect(storage.files.has(`u/ana/${first}`)).toBe(false);
  expect((await db.repo(uploads).findById(second))?.usedAt).toBeTruthy();
});
