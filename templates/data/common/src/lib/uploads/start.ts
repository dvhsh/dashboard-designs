/**
 * @file start.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Opens an upload: checks what is declared against the kind's limits, clears the caller's abandoned uploads, and records a pending upload the bytes can then be sent to.
 * @whererun [SERVER]
 */

import {
  UPLOAD_KINDS,
  UPLOAD_NAME_MAX,
  UPLOAD_PENDING_MS,
  type UploadKind,
} from "@/constants/uploads";
import type { Actor } from "@/lib/auth/actor";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";

/** What the browser declares before sending the bytes. */
export type UploadRequest = { kind: UploadKind; name: string; size: number; type: string };

/** What startUpload talks to. */
export type UploadDeps = { db: Db; now?: () => Date };

const refuse = (
  key: string,
  code: "VALIDATION" | "TOO_LARGE" | "UNSUPPORTED_MEDIA" = "VALIDATION",
) => new AppError(code, `errors.${key}`);

/**
 * Checks a declared file against its kind, without touching storage.
 * @param input The declaration.
 */
export const checkDeclared = (input: UploadRequest): void => {
  const rules = UPLOAD_KINDS[input.kind];
  if (!rules) throw refuse("uploadWrongType", "UNSUPPORTED_MEDIA");
  const name = input.name.trim();
  if (!name || name.length > UPLOAD_NAME_MAX || /[/\\\0]/.test(name)) throw refuse("uploadName");
  if (!Number.isInteger(input.size) || input.size <= 0) throw refuse("uploadEmpty");
  if (input.size > rules.maxBytes) throw refuse("uploadTooBig", "TOO_LARGE");
  if (rules.types && !(rules.types as readonly string[]).includes(input.type))
    throw refuse("uploadWrongType", "UNSUPPORTED_MEDIA");
};

/**
 * Opens an upload for a signed-in user.
 * @param input What the browser declares.
 * @param actor The caller; must be a user.
 * @param deps The database and clock.
 * @returns The upload id and the URL to PUT the bytes to.
 */
export const startUpload = async (
  input: UploadRequest,
  actor: Actor,
  { db, now = () => new Date() }: UploadDeps,
): Promise<{ id: string; url: string }> => {
  if (actor.kind !== "user") throw new AppError("UNAUTHORIZED");
  checkDeclared(input);
  const repo = db.repo(uploads);
  const cutoff = new Date(now().getTime() - UPLOAD_PENDING_MS).toISOString();
  // Abandoned uploads go when their owner starts the next one: no sweeper to run.
  const pending = await repo.findMany({
    where: { userId: actor.id, status: "pending" },
    limit: 200,
  });
  await Promise.all(
    pending.items.filter((u) => u.createdAt < cutoff).map((u) => repo.remove(u.id)),
  );
  const id = crypto.randomUUID();
  await repo.insert({
    id,
    userId: actor.id,
    kind: input.kind,
    name: input.name.trim(),
    type: input.type,
    size: input.size,
    key: `u/${actor.id}/${id}`,
    status: "pending",
    createdAt: now().toISOString(),
  });
  return { id, url: `/api/uploads/${id}` };
};
