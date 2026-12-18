/**
 * @file scoped.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The only way to reach a workspace's rows: a repo bound to one workspace that adds its id to every filter and insert, and treats another workspace's rows as missing.
 * @whererun [SERVER]
 */

import { COLLECTIONS } from "@/lib/db/collections";
import { type WebhookDelivery, webhookDeliveries } from "@/lib/db/collections/webhooks";
import type { Collection, Db, Doc, Repo, Where } from "@/lib/db/types";

/** A workspace's repo: the same calls, with `orgId` filled in and never taken from the caller. */
export type ScopedRepo<T extends Doc & { orgId: string }> = Omit<
  Repo<T>,
  "insert" | "update" | "updateIf"
> & {
  updateIf: (
    id: string,
    expect: Where<T>,
    patch: Partial<Omit<T, "id" | "orgId">>,
  ) => Promise<T | null>;
  insert: (doc: Omit<T, "id" | "orgId"> & { id?: string }) => Promise<T>;
  update: (id: string, patch: Partial<Omit<T, "id" | "orgId">>) => Promise<T | null>;
};

/**
 * A repo over `collection` that sees only `orgId`'s rows.
 * @param db The database.
 * @param collection A collection made with defineOrgCollection.
 * @param orgId The workspace.
 */
export const scopedRepo = <T extends Doc & { orgId: string }>(
  db: Db,
  collection: Collection<T>,
  orgId: string,
): ScopedRepo<T> => {
  const repo = db.repo(collection);
  const where = (w: Where<T> = {}): Where<T> => ({ ...w, orgId }) as Where<T>;
  const mine = async (id: string): Promise<T | null> => {
    const row = await repo.findById(id);
    return row && row.orgId === orgId ? row : null;
  };
  return {
    findById: mine,
    findOne: (w) => repo.findOne(where(w)),
    findMany: (options = {}) => repo.findMany({ ...options, where: where(options.where) }),
    insert: (doc) => repo.insert({ ...doc, orgId } as unknown as Omit<T, "id">),
    update: async (id, patch) =>
      (await mine(id))
        ? repo.update(id, { ...patch, orgId } as unknown as Partial<Omit<T, "id">>)
        : null,
    updateIf: (id, expect, patch) =>
      repo.updateIf(id, where(expect), { ...patch, orgId } as unknown as Partial<Omit<T, "id">>),
    remove: async (id) => ((await mine(id)) ? repo.remove(id) : false),
  };
};

/**
 * Removes every row of every workspace collection that belongs to `orgId`, for a workspace that
 * is gone (its last member deleted their account).
 * @param db The database.
 * @param orgId The workspace.
 */
export const purgeWorkspaceData = async (db: Db, orgId: string): Promise<void> => {
  for (const collection of COLLECTIONS.filter((c) => c.scope === "org")) {
    const repo = db.repo(collection);
    let page = await repo.findMany({ where: { orgId } as Where<Doc>, limit: 200 });
    while (page.items.length > 0) {
      for (const row of page.items) await repo.remove(row.id);
      page = await repo.findMany({ where: { orgId } as Where<Doc>, limit: 200 });
    }
  }
};

/**
 * The one cross-workspace read: webhook deliveries due for sending, for the cron run (a system
 * actor). Each one is then handled through its own workspace's scopedRepo.
 * @param db The database.
 * @param now The current time.
 * @param limit The most to return.
 */
export const dueDeliveries = async (
  db: Db,
  now: Date,
  limit: number,
): Promise<WebhookDelivery[]> => {
  // Filters are equality only, so read every pending row (bounded) and pick the due ones: rows
  // waiting for a later retry must never hide one that is due.
  const repo = db.repo(webhookDeliveries);
  const pending: WebhookDelivery[] = [];
  let after: string | undefined;
  for (let pages = 0; pages < 50; pages++) {
    const page = await repo.findMany({ where: { status: "pending" }, limit: 200, after });
    pending.push(...page.items);
    if (!page.next) break;
    after = page.next;
  }
  return pending
    .filter((d) => d.nextAttemptAt <= now.toISOString())
    .sort((a, b) => a.nextAttemptAt.localeCompare(b.nextAttemptAt))
    .slice(0, limit);
};
