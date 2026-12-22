---
name: dashboard-uploads
description: Use when a dashboard-designs app stores files people upload - a profile picture, attachments, documents - or when reviewing uploads for size limits, fake file types, private access, progress, or abandoned files. Builds on dashboard-inputs (FileInput) and the target's Storage (R2 binding on Cloudflare, disk on Coolify). Triggers on "upload", "file upload", "avatar", "profile picture", "attachment", "progress bar", "storage", "R2", "S3", "presigned", "multipart", "Content-Disposition", "nosniff".
---

# Dashboard uploads

Files upload one at a time, as soon as they are picked, through a ticketed route that streams them into the target's `Storage`. The form then carries only the upload ids. Every limit is enforced on the server while the bytes arrive. Files are private to their uploader (and admins).

## Flow

1. **Start.** `UploadField` calls `startUploadAction({ kind, name, size, type })`.
   - The server checks the declaration against `UPLOAD_KINDS`.
   - It removes this person's abandoned pending uploads (older than `UPLOAD_PENDING_MS`, 1 hour).
   - It records a pending upload under the key `u/<userId>/<id>`, and answers `/api/uploads/<id>`.
2. **Send.** `uploadFile` PUTs the bytes with `XMLHttpRequest`, because `fetch` reports no upload progress. `receiveUpload` streams them into storage through a guard:
   - A body past the declared size stops at once (413).
   - A short body fails.
   - An image must start with its type's signature (PNG, JPEG, WebP); otherwise 415.
   - On any failure the stored object is removed and the upload stays pending.
3. **Use.** The form submits the ids. Each finished attempt writes its own key (`u/<userId>/<id>/<attempt>`), so a failing retry can never delete the bytes of one that finished. The action resolves them with `readyUploads(ids, actor, kind)`, which keeps only the caller's own, finished uploads of that kind and drops the rest without a word.
4. **Read.** `GET /api/uploads/<id>` serves the owner or an admin. Anyone else gets 404, never 403. Files are served with `nosniff`, and anything but an image downloads as `application/octet-stream` (never the type the browser declared) with an RFC 5987 encoded name. The quota counts every upload the person holds.

## Files

| File | Use |
|---|---|
| `src/constants/uploads.ts` | `UPLOAD_KINDS`: `avatar` (PNG, JPEG, WebP, 2 MB) and `attachment` (any type, 10 MB). Add a kind here. |
| `src/lib/db/collections/uploads.ts` | The `uploads` collection |
| `src/lib/uploads/` | `start`, `receive` (plus `sniffImage`), `serve` (plus `disposition`), `ready`, `client` (`uploadFile`), `avatar` |
| `src/app/api/uploads/[id]/route.ts` | PUT (30 a minute per person) and GET |
| `src/app/[locale]/(dashboard)/upload-actions.ts` | `startUploadAction` |
| `src/components/shared/upload-field.tsx` | `UploadField`: `FileInput` with `submitFiles={false}`, a `<progress>` per file, a hidden id per finished file, and **Try again** |

The sample is the profile picture on `/settings`: `AvatarForm`, then `setAvatarAction`, then `setAvatar`, which writes `user.image` as `/api/uploads/<id>`. It renders through `Img` with `unoptimized`, because the image optimizer would fetch it without the session.

## Limits

- **Quota:** one person holds at most `UPLOAD_QUOTA_BYTES` (100 MB), pending and finished together. Past it, `errors.uploadQuota`.
- **Housekeeping:** starting an upload removes that person's abandoned pending uploads (1 hour) and the finished ones no form used within a day (`UPLOAD_UNUSED_MS`), each with its bytes. A consumer marks what it keeps with `usedAt`. `setAvatar` does this, and also removes the picture it replaces.
- **R2:** a streamed body needs a known length. `Storage.put` takes `size`, and the Cloudflare store wraps the stream in `FixedLengthStream`.
- **API clients:** a PUT must carry `Content-Length` equal to the declared size, so chunked bodies are refused. An API key can read its user's files (GET) but cannot upload them.

- **Workers:** a request body can be at most 100 MB on the free plan (more on paid plans).
- **Next:** the proxy buffers up to 10 MB of a body. The `attachment` limit sits at exactly that.
- **Above that:** raising either limit needs a direct-to-bucket transport (an S3 presigned PUT, with bucket CORS), which this skill does not ship.
- No resizing. Use the target's image service, or store a size the browser chose.
- Uploads need JS. Before hydration the field cannot upload.

## Rulings

- Uploads stream through the app rather than straight to the bucket, so neither target needs S3 credentials or CORS.
- An expired upload answers 404, not 410.
- Every route response is `no-store`, so private files are re-read on each view.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
