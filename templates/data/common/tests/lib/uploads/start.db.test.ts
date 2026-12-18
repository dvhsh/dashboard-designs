/**
 * @file start.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Starting an upload checks the kind's limits and the name, clears the caller's abandoned uploads, and hands back the URL to send the bytes to.
 * @whererun [SERVER]
 */

import { beforeEach, describe, expect, test } from "vitest";
import type { Actor } from "@/lib/auth/actor";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { startUpload } from "@/lib/uploads/start";
import { openTestDb } from "../../_helpers/test-db";

const T0 = new Date("2026-12-17T12:00:00Z");
const ana: Actor = { kind: "user", id: "ana", role: "user" };
const ben: Actor = { kind: "user", id: "ben", role: "user" };

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
});

const deps = (at = T0) => ({ db, now: () => at });
const png = { kind: "avatar" as const, name: "me.png", size: 1000, type: "image/png" };

const codeOf = async (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e: unknown) => (e instanceof AppError ? e.message : String(e)),
  );

describe("startUpload", () => {
  test("a valid avatar gets a pending upload and its URL", async () => {
    const { id, url } = await startUpload(png, ana, deps());
    expect(url).toBe(`/api/uploads/${id}`);
    const row = await db.repo(uploads).findById(id);
    expect(row).toMatchObject({ userId: "ana", status: "pending", key: `u/ana/${id}`, size: 1000 });
  });

  test("each kind's limits hold", async () => {
    expect(await codeOf(startUpload({ ...png, size: 2_000_001 }, ana, deps()))).toBe(
      "errors.uploadTooBig",
    );
    expect(await codeOf(startUpload({ ...png, type: "image/gif" }, ana, deps()))).toBe(
      "errors.uploadWrongType",
    );
    expect(
      await codeOf(
        startUpload(
          { kind: "attachment", name: "a.zip", size: 9_000_000, type: "application/zip" },
          ana,
          deps(),
        ),
      ),
    ).toBe("ok");
    expect(await codeOf(startUpload({ ...png, size: 0 }, ana, deps()))).toBe("errors.uploadEmpty");
  });

  test("a name with a slash is refused", async () => {
    expect(await codeOf(startUpload({ ...png, name: "../me.png" }, ana, deps()))).toBe(
      "errors.uploadName",
    );
  });

  test("starting clears the caller's abandoned uploads, not anyone else's", async () => {
    const old = await startUpload(png, ana, deps(new Date(T0.getTime() - 2 * 3_600_000)));
    const others = await startUpload(png, ben, deps(new Date(T0.getTime() - 2 * 3_600_000)));
    await startUpload(png, ana, deps());
    expect(await db.repo(uploads).findById(old.id)).toBeNull();
    expect(await db.repo(uploads).findById(others.id)).not.toBeNull();
  });
});
