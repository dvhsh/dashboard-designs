/**
 * @file avatar.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sets the profile picture from an upload the form sent: only the caller's own finished avatar counts.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { FormState } from "@/lib/auth/forms";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { reportError } from "@/lib/observability/report-error";
import type { Storage } from "@/lib/storage-types";
import { readyUploads } from "@/lib/uploads/ready";

/** What setAvatar talks to. `setImage` writes the account's image URL. */
export type AvatarDeps = { db: Db; setImage: (url: string) => Promise<void>; storage: Storage };

/**
 * Points the account's image at the submitted avatar upload.
 * @param form The form; `avatar` holds the upload id.
 * @param actor The caller.
 * @param deps The database and the account writer.
 */
export const setAvatar = async (
  form: FormData,
  actor: Actor,
  { db, storage, setImage }: AvatarDeps,
): Promise<FormState> => {
  const ids = form.getAll("avatar").filter((v): v is string => typeof v === "string");
  const [upload] = (await readyUploads(ids, actor, "avatar", { db })).slice(-1);
  if (!upload) return { fields: { avatar: "settings.avatar.required" } };
  await setImage(`/api/uploads/${upload.id}`);
  const repo = db.repo(uploads);
  await repo.update(upload.id, { usedAt: new Date().toISOString() });
  // The picture it replaces is no longer shown anywhere: remove it and its bytes.
  const mine = await repo.findMany({
    where: { userId: upload.userId, kind: "avatar" },
    limit: 200,
  });
  const old = mine.items.filter((u) => u.id !== upload.id && u.usedAt);
  await Promise.all(
    old.map(async (u) => {
      await repo.remove(u.id);
      await storage
        .remove(u.key)
        .catch((error: unknown) => reportError("warn", error, { area: "uploads", step: "avatar" }));
    }),
  );
  return { ok: true };
};
