/**
 * @file uploads.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Uploaded files: who sent them, what they claim to be, where the bytes live, and whether all of them arrived.
 * @whererun [SERVER]
 */

import type { UploadKind } from "@/constants/uploads";
import { defineCollection } from "@/lib/db/types";

/** One upload. `key` is where the bytes are in Storage. */
export type Upload = {
  id: string;
  userId: string;
  kind: UploadKind;
  name: string;
  type: string;
  size: number;
  key: string;
  status: "pending" | "ready";
  createdAt: string;
};

/** Uploads, found by owner and status. */
export const uploads = defineCollection<Upload>("uploads", [{ fields: ["userId", "status"] }]);
