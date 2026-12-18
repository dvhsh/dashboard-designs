/**
 * @file serve.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads a finished upload back: the owner or an admin only (anyone else gets 404, so ids reveal nothing), never sniffed by the browser, and anything but an image as a download.
 * @whererun [SERVER]
 */

import type { Actor } from "@/lib/auth/actor";
import { uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import type { Storage } from "@/lib/storage-types";

/** What serveUpload talks to. */
export type ServeDeps = { db: Db; storage: Storage };

/** Images the browser may show in place; everything else downloads. */
const INLINE = new Set(["image/png", "image/jpeg", "image/webp"]);

const isAdmin = (actor: Actor): boolean =>
  actor.kind === "user" && actor.role.split(",").includes("admin");

/**
 * A `Content-Disposition` value that cannot break out of its header: an ASCII fallback name
 * with quotes and control characters replaced, plus the exact name in RFC 5987 form.
 * @param kind inline or attachment.
 * @param name The file name as uploaded.
 */
export const disposition = (kind: "inline" | "attachment", name: string): string => {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what is removed.
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
};

/**
 * The upload as a response.
 * @param id The upload id.
 * @param actor The caller.
 * @param deps The database and storage.
 */
export const serveUpload = async (
  id: string,
  actor: Actor,
  { db, storage }: ServeDeps,
): Promise<Response> => {
  const upload = await db.repo(uploads).findById(id);
  const owner = actor.kind === "user" ? actor.id : actor.kind === "apiKey" ? actor.userId : null;
  if (!upload || upload.status !== "ready" || (upload.userId !== owner && !isAdmin(actor)))
    throw new AppError("NOT_FOUND");
  const file = await storage.get(upload.key);
  if (!file) throw new AppError("NOT_FOUND");
  return new Response(file.body, {
    headers: {
      // Only the sniff-checked image types keep their own type; anything else downloads as bytes.
      "content-type": INLINE.has(upload.type) ? upload.type : "application/octet-stream",
      "content-length": String(upload.size),
      "content-disposition": disposition(
        INLINE.has(upload.type) ? "inline" : "attachment",
        upload.name,
      ),
      "x-content-type-options": "nosniff",
    },
  });
};
