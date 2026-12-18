/**
 * @file uploads.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What each kind of upload may be, and how long an unfinished one is kept.
 * @whererun [SHARED]
 */

/** Per kind: allowed MIME types (null: any) and the largest size in bytes. */
export const UPLOAD_KINDS = {
  avatar: { types: ["image/png", "image/jpeg", "image/webp"], maxBytes: 2_000_000 },
  attachment: { types: null, maxBytes: 10_000_000 },
} as const satisfies Record<string, { types: readonly string[] | null; maxBytes: number }>;

/** One kind of upload. */
export type UploadKind = keyof typeof UPLOAD_KINDS;

/** An upload not finished within this long is abandoned and removed. */
export const UPLOAD_PENDING_MS = 3_600_000;

/** A finished upload no form has used is removed after this long. */
export const UPLOAD_UNUSED_MS = 24 * 3_600_000;

/** The most bytes one person may hold in uploads, pending and finished together. */
export const UPLOAD_QUOTA_BYTES = 100_000_000;

/** The longest file name kept, in characters. */
export const UPLOAD_NAME_MAX = 200;
