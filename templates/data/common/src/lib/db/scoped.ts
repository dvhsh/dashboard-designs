/**
 * @file scoped.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The only way to reach a workspace's rows: a repo bound to one workspace that adds its id to every filter and insert, and treats another workspace's rows as missing.
 * @whererun [SERVER]
 */

import type { Collection, Db, Doc, Repo, Where } from "@/lib/db/types";

/** A workspace's repo: the same calls, with `orgId` filled in and never taken from the caller. */
export type ScopedRepo<T extends Doc & { orgId: string }> = Omit<Repo<T>, "insert" | "update"> & {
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
    remove: async (id) => ((await mine(id)) ? repo.remove(id) : false),
  };
};
