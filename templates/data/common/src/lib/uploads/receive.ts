/**
 * @file receive.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Takes an upload's bytes: only the owner, only while pending and not expired, and only exactly the declared size. An image must start with its type's signature. Anything else stores nothing.
 * @whererun [SERVER]
 */

import { UPLOAD_PENDING_MS } from "@/constants/uploads";
import type { Actor } from "@/lib/auth/actor";
import { type Upload, uploads } from "@/lib/db/collections/uploads";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { reportError } from "@/lib/observability/report-error";
import type { Storage } from "@/lib/storage-types";

/** What receiveUpload talks to. */
export type ReceiveDeps = { db: Db; storage: Storage; now?: () => Date };

/** File signatures for the image types uploads accept. */
const SIGNATURES: Record<string, (b: Uint8Array) => boolean> = {
  "image/png": (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v),
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) =>
    String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...b.slice(8, 12)) === "WEBP",
};

/** Bytes needed to tell the types apart. */
const SNIFF_BYTES = 12;

/**
 * True when `bytes` start like `type`. Types without a signature here (non-images) pass.
 * @param bytes The first bytes of the file.
 * @param type The declared MIME type.
 */
export const sniffImage = (bytes: Uint8Array, type: string): boolean =>
  type.startsWith("image/") ? (SIGNATURES[type]?.(bytes) ?? false) : true;

/** The caller's own upload, still pending and not expired; anything else is "not found". */
const openUpload = async (id: string, actor: Actor, db: Db, now: Date): Promise<Upload> => {
  const upload = await db.repo(uploads).findById(id);
  const owner = actor.kind === "user" ? actor.id : null;
  const fresh = upload && now.getTime() - Date.parse(upload.createdAt) < UPLOAD_PENDING_MS;
  if (!upload || upload.userId !== owner || upload.status !== "pending" || !fresh)
    throw new AppError("NOT_FOUND");
  return upload;
};

/**
 * Streams the request body into storage under the upload's key, then marks it ready.
 * @param id The upload id from the URL.
 * @param request The PUT request.
 * @param actor The caller.
 * @param deps The database, storage and clock.
 */
export const receiveUpload = async (
  id: string,
  request: Request,
  actor: Actor,
  { db, storage, now = () => new Date() }: ReceiveDeps,
): Promise<Upload> => {
  const upload = await openUpload(id, actor, db, now());
  if (Number(request.headers.get("content-length")) !== upload.size || !request.body)
    throw new AppError("VALIDATION", "errors.uploadIncomplete");

  let seen = 0;
  let head = new Uint8Array(0);
  let failed: AppError | undefined;
  const fail = (error: AppError) => {
    failed = error;
    return error;
  };
  const guard = new TransformStream<Uint8Array, Uint8Array>({
    transform: (chunk, controller) => {
      seen += chunk.byteLength;
      if (seen > upload.size) throw fail(new AppError("TOO_LARGE", "errors.uploadTooBig"));
      if (head.length < SNIFF_BYTES) {
        head = new Uint8Array([...head, ...chunk.slice(0, SNIFF_BYTES - head.length)]);
        if ((head.length >= SNIFF_BYTES || seen === upload.size) && !sniffImage(head, upload.type))
          throw fail(new AppError("UNSUPPORTED_MEDIA", "errors.uploadMismatch"));
      }
      controller.enqueue(chunk);
    },
    flush: () => {
      if (seen !== upload.size) throw fail(new AppError("VALIDATION", "errors.uploadIncomplete"));
    },
  });

  // Each attempt writes its own key: a failing attempt can only remove its own bytes, never
  // those of one that finished while it ran.
  const key = `${upload.key.split("/").slice(0, 3).join("/")}/${crypto.randomUUID()}`;
  try {
    await storage.put(key, request.body.pipeThrough(guard), {
      contentType: upload.type,
      size: upload.size,
    });
  } catch (error) {
    // A partial object must not outlive the failure.
    await storage
      .remove(key)
      .catch((cleanup: unknown) =>
        reportError("warn", cleanup, { area: "uploads", step: "cleanup" }),
      );
    throw (
      failed ??
      (error instanceof AppError ? error : new AppError("VALIDATION", "errors.uploadIncomplete"))
    );
  }
  const ready = await db.repo(uploads).update(upload.id, { status: "ready", key });
  if (!ready) throw new AppError("NOT_FOUND");
  return ready;
};
