/**
 * @file export.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Download my data" holds the caller's own records and nothing secret: no tokens, hashes or keys.
 * @whererun [SERVER]
 */

import { beforeEach, expect, test } from "vitest";
import { collectAccountData } from "@/lib/account/export";
import type { Auth } from "@/lib/auth/auth";
import { recordAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import { notify } from "@/lib/notifications/notify";
import { startUpload } from "@/lib/uploads/start";
import { signUp, testAuth } from "../../_helpers/test-auth";
import { openTestDb } from "../../_helpers/test-db";

let auth: Auth;
let db: Db;
beforeEach(async () => {
  auth = testAuth();
  db = await openTestDb();
});

test("the caller's own data, nothing of anyone else's, no secrets", async () => {
  const ana = await signUp(auth, "ana@x.dev");
  const ben = await signUp(auth, "ben@x.dev");
  const anaActor = { kind: "user" as const, id: ana.userId, role: "user" };
  await auth.api.createApiKey({ body: { name: "ci" }, headers: ana.headers });
  await notify({ userId: ana.userId, kind: "system", text: "mine", href: null }, { db });
  await notify({ userId: ben.userId, kind: "system", text: "theirs", href: null }, { db });
  await startUpload({ kind: "avatar", name: "me.png", size: 5, type: "image/png" }, anaActor, {
    db,
  });
  await recordAudit(db, {
    actorKind: "user",
    actorId: ana.userId,
    action: "x.do",
    targetType: "x",
    targetId: null,
    after: null,
  });

  const data = await collectAccountData({ auth, db, headers: ana.headers });
  expect(data.profile.email).toBe("ana@x.dev");
  expect(data.notifications.map((n) => n.text)).toEqual(["mine"]);
  expect(data.uploads.map((u) => u.name)).toEqual(["me.png"]);
  expect(data.apiKeys.map((k) => k.name)).toEqual(["ci"]);
  expect(data.sessions.length).toBeGreaterThan(0);
  expect(data.audit.map((a) => a.action)).toEqual(["x.do"]);

  const json = JSON.stringify(data);
  expect(json).not.toContain("ben@x.dev");
  expect(json).not.toMatch(/"(token|key|hash|secret|password)"\s*:/i);
});
