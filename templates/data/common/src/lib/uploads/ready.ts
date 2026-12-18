/**
 * @file ready.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Turns the upload ids a form sent into uploads a server action may use: only the caller's own, finished, of the kind the form takes.
 * @whererun [SERVER]
 */

import type { UploadKind } from "@/constants/uploads";
import type { Actor } from "@/lib/auth/actor";
import { type Upload, uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";

/**
 * The usable uploads among `ids`, in the order given. Anything else is dropped without a word:
 * an id the caller cannot use says nothing about whether it exists.
 * @param ids Ids from the form.
 * @param actor The caller.
 * @param kind The kind the form takes.
 * @param deps The database.
 */
export const readyUploads = async (
  ids: string[],
  actor: Actor,
  kind: UploadKind,
  { db }: { db: Db },
): Promise<Upload[]> => {
  if (actor.kind !== "user") return [];
  const repo = db.repo(uploads);
  const found = await Promise.all(
    [...new Set(ids)].slice(0, 50).map((id) => repo
        .findById(id)
        .catch(() => null) // a malformed id, which some stores refuse, is not the caller's upload),
  );
  return found.filter(
    (u): u is Upload =>
      u !== null && u.userId === actor.id && u.status === "ready" && u.kind === kind,
  );
};
