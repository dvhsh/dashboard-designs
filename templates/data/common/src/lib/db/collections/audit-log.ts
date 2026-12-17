/**
 * @file audit-log.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Audit log: who did what to which record, with before and after. Fed by the command registry.
 * @whererun [SERVER]
 */

import { type Db, defineCollection, type Json, type Page } from "@/lib/db/types";

/** Who acted: a signed-in user, an API key, or the system itself (cron, migrations). */
export type ActorKind = "user" | "apiKey" | "system";

/** One audit entry. Never holds secrets: redact before recording. */
export type AuditEntry = {
  id: string;
  actorKind: ActorKind;
  /** User id or API key id; null for system. */
  actorId: string | null;
  /** Dotted verb, e.g. "project.update". Matches the command id when one exists. */
  action: string;
  targetType: string;
  targetId: string | null;
  before: Json;
  after: Json;
  metadata: { [key: string]: Json };
  /** ISO time. */
  at: string;
};

/** The audit collection. */
export const auditLog = defineCollection<AuditEntry>("audit_log", [
  { fields: ["at"] },
  { fields: ["actorId", "at"] },
  { fields: ["targetType", "targetId", "at"] },
]);

/** What a caller supplies; id and time are filled in. */
export type AuditInput = Omit<AuditEntry, "id" | "at" | "before" | "after" | "metadata"> &
  Partial<Pick<AuditEntry, "before" | "after" | "metadata">>;

/**
 * Record an entry. Pass the transaction handle so the entry commits with the change it describes.
 * @param db Db or transaction handle.
 * @param input The entry.
 * @param now Clock, injectable for tests.
 */
export const recordAudit = (
  db: Db,
  input: AuditInput,
  now: Date = new Date(),
): Promise<AuditEntry> =>
  db.repo(auditLog).insert({
    before: null,
    after: null,
    metadata: {},
    ...input,
    at: now.toISOString(),
  });

/**
 * Newest entries first, optionally for one actor or target.
 * @param db Db handle.
 * @param filter Actor or target to narrow to.
 * @param after Cursor from the previous page.
 */
export const listAudit = (
  db: Db,
  filter: Partial<Pick<AuditEntry, "actorId" | "targetType" | "targetId">> = {},
  after?: string,
): Promise<Page<AuditEntry>> => db.repo(auditLog).findMany({ where: filter, order: "desc", after });
