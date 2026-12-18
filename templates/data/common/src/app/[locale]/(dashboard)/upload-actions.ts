/**
 * @file upload-actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The server action that opens an upload for the signed-in person; UploadField calls it before sending the bytes.
 * @whererun [SERVER]
 */

"use server";

import { z } from "zod";
import { UPLOAD_KINDS, type UploadKind } from "@/constants/uploads";
import { action } from "@/lib/action";
import { getDb } from "@/lib/db";
import { storage } from "@/lib/storage";
import { startUpload } from "@/lib/uploads/start";

const declared = z.object({
  kind: z.enum(Object.keys(UPLOAD_KINDS) as [UploadKind, ...UploadKind[]]),
  name: z.string(),
  size: z.number(),
  type: z.string(),
});

/** Opens an upload; the limits are checked again when the bytes arrive. */
export const startUploadAction = async (raw: unknown) =>
  action({ input: declared, permission: null }, async (data, actor) =>
    startUpload(data, actor, { db: await getDb(), storage }),
  )(raw);
