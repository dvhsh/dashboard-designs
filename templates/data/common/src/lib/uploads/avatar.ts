/**
 * @file avatar.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sets the profile picture from an upload the form sent: only the caller's own finished avatar counts.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import type { FormState } from "@/lib/auth/forms";
import type { Db } from "@/lib/db/types";
import { readyUploads } from "@/lib/uploads/ready";

/** What setAvatar talks to. `setImage` writes the account's image URL. */
export type AvatarDeps = { db: Db; setImage: (url: string) => Promise<void> };

/**
 * Points the account's image at the submitted avatar upload.
 * @param form The form; `avatar` holds the upload id.
 * @param actor The caller.
 * @param deps The database and the account writer.
 */
export const setAvatar = async (
  form: FormData,
  actor: Actor,
  { db, setImage }: AvatarDeps,
): Promise<FormState> => {
  const ids = form.getAll("avatar").filter((v): v is string => typeof v === "string");
  const [upload] = (await readyUploads(ids, actor, "avatar", { db })).slice(-1);
  if (!upload) return { fields: { avatar: "settings.avatar.required" } };
  await setImage(`/api/uploads/${upload.id}`);
  return { ok: true };
};
