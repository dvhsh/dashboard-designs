/**
 * @file export.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Download my data": everything the app keeps about the caller, as one JSON document. Nothing secret goes in: no session tokens, key hashes, TOTP secrets or passwords.
 * @whererun [SERVER]
 */

import { every } from "@/lib/account/purge";
import type { Auth } from "@/lib/auth/auth";
import { listKeys, listSessions } from "@/lib/auth/forms";
import { listPasskeys } from "@/lib/auth/passkeys";
import { auditLog } from "@/lib/db/collections/audit-log";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { allOf, prefsOf } from "@/lib/notifications/inbox";

/** What collectAccountData talks to: auth and the request's headers (the caller's session). */
export type ExportDeps = { auth: Auth; db: Db; headers: Headers };

/**
 * The caller's data.
 * @param deps Auth, database and the caller's request headers.
 */
export const collectAccountData = async ({ auth, db, headers }: ExportDeps) => {
  const session = await auth.api.getSession({ headers });
  if (!session) throw new AppError("UNAUTHORIZED");
  const { user } = session;
  const actor = { kind: "user" as const, id: user.id, role: String(user.role ?? "user") };
  const mine = { items: await every(db, uploads, { userId: user.id }) };
  const audit = { items: await every(db, auditLog, { actorId: user.id }) };
  return {
    exportedAt: new Date().toISOString(),
    profile: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      role: actor.role,
      createdAt: new Date(user.createdAt).toISOString(),
    },
    sessions: (await listSessions({ auth, headers })).map(({ id: _id, ...rest }) => rest),
    passkeys: (await listPasskeys(actor, { auth } as never)).map(({ id: _id, ...rest }) => rest),
    apiKeys: (await listKeys({ auth, headers })).map(({ id: _id, start, ...rest }) => ({
      ...rest,
      prefix: start,
    })),
    uploads: mine.items.map(({ name, type, size, kind, status, createdAt }) => ({
      name,
      type,
      size,
      kind,
      status,
      createdAt,
    })),
    notifications: (await allOf(user.id, db)).map(({ text, href, createdAt, readAt }) => ({
      text,
      href,
      createdAt,
      readAt,
    })),
    notificationEmail: await prefsOf(user.id, db),
    audit: audit.items.map(({ action, targetType, targetId, at }) => ({
      action,
      targetType,
      targetId,
      at,
    })),
  };
};

/** The export document. */
export type AccountExport = Awaited<ReturnType<typeof collectAccountData>>;
