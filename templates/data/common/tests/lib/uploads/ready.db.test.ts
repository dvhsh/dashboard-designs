/**
 * @file ready.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A form's upload ids count only when they are the caller's own, finished, and of the kind the form takes.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { readyUploads } from "@/lib/uploads/ready";
import { startUpload } from "@/lib/uploads/start";
import { openTestDb } from "../../_helpers/test-db";

const ana: Actor = { kind: "user", id: "ana", role: "user" };
const ben: Actor = { kind: "user", id: "ben", role: "user" };

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const make = async (who: Actor, kind: "avatar" | "attachment", ready: boolean) => {
  const type = kind === "avatar" ? "image/png" : "text/plain";
  const { id } = await startUpload({ kind, name: "f", size: 5, type }, who, { db });
  if (ready) await db.repo(uploads).update(id, { status: "ready" });
  return id;
};

test("only the caller's ready uploads of the kind count", async () => {
  const mine = await make(ana, "avatar", true);
  const pending = await make(ana, "avatar", false);
  const wrongKind = await make(ana, "attachment", true);
  const theirs = await make(ben, "avatar", true);
  const found = await readyUploads([mine, pending, wrongKind, theirs, "nope"], ana, "avatar", {
    db,
  });
  expect(found.map((u) => u.id)).toEqual([mine]);
});
